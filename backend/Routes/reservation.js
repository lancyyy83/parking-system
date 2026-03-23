import express from 'express';
import pool from '../db.js';
import { authenticateToken } from "./authmiddleware.js";

const router = express.Router();

/**
 * 1. GET ALL RESERVATIONS
 * Fetches the list for the main table, joining vehicle and space details.
 */
router.get('/', authenticateToken, async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT 
        r.reservation_id AS id,
        v.plate_number AS "plateNumber",
        'Customer' AS name, 
        vt.type_name AS "vehicleType",
        v.brand, v.model, v.color,
        r.start_at AS "startDate",
        r.end_at AS "endDate",
        ps.space_code AS "spaceCode",
        z.name AS "lotName",
        r.status
      FROM test.reservation r
      LEFT JOIN test.vehicle v ON r.vehicle_id = v.vehicle_id
      LEFT JOIN test.parkingspace ps ON r.space_id = ps.space_id
      LEFT JOIN test.parking_zone z ON ps.zone_id = z.zone_id
      LEFT JOIN test.vehicle_types vt ON v.type_id = vt.type_id
      ORDER BY r.start_at DESC
    `);
    res.json(result.rows);
  } catch (err) {
    console.error("GET Reservations Error:", err.message);
    res.status(500).json({ error: "Failed to fetch reservations" });
  }
});

/**
 * 2. GET AVAILABLE SPACES
 * Specifically for the Map View inside the Booking Modal.
 */
router.get('/spaces', authenticateToken, async (req, res) => {
  try {
    const query = `
      SELECT 
        s.space_id, 
        s.space_code, 
        s.status, 
        z.name AS zone_name
      FROM test.parkingspace s
      LEFT JOIN test.parking_zone z ON s.zone_id = z.zone_id
      ORDER BY s.space_code ASC;
    `;
    const result = await pool.query(query);
    res.json(result.rows);
  } catch (err) {
    console.error("GET Spaces Error:", err.message);
    res.status(500).json({ error: "Failed to fetch spaces" });
  }
});

/**
 * 3. CREATE NEW BOOKING
 * Handles vehicle lookup/creation, reservation entry, and space status update.
 */
router.post('/create', authenticateToken, async (req, res) => {
  const { 
    plateNumber, brand, model, color, vehicleType, 
    spaceId, startDate, startTime, endDate, endTime 
  } = req.body;
  
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    // --- STEP 1: PRE-CHECK SPACE AVAILABILITY ---
    const spaceCheck = await client.query(
      'SELECT status FROM test.parkingspace WHERE space_id = $1',
      [spaceId]
    );

    if (spaceCheck.rows.length === 0) throw new Error("Space not found.");
    if (spaceCheck.rows[0].status !== 'Available') {
      throw new Error("This space is no longer available. Please select another.");
    }

    // --- STEP 2: FORMAT TIMESTAMPS ---
    const startAt = new Date(`${startDate}T${startTime}:00`).toISOString();
    const endAt = new Date(`${endDate || startDate}T${endTime || startTime}:00`).toISOString();

    // --- STEP 3: UPSERT VEHICLE ---
    let vehicleRes = await client.query(
      'SELECT vehicle_id FROM test.vehicle WHERE plate_number = $1', 
      [plateNumber.toUpperCase()]
    );
    
    let vehicleId;
    if (vehicleRes.rows.length > 0) {
      vehicleId = vehicleRes.rows[0].vehicle_id;
    } else {
      const newVehicle = await client.query(`
        INSERT INTO test.vehicle (plate_number, brand, model, color, type_id)
        VALUES ($1, $2, $3, $4, (SELECT type_id FROM test.vehicle_types WHERE LOWER(type_name) = LOWER($5) LIMIT 1))
        RETURNING vehicle_id
      `, [plateNumber.toUpperCase(), brand, model, color, vehicleType]);
      vehicleId = newVehicle.rows[0].vehicle_id;
    }

    // --- STEP 4: INSERT RESERVATION ---
    const reservationInsert = await client.query(`
      INSERT INTO test.reservation (space_id, vehicle_id, start_at, end_at, status)
      VALUES ($1, $2, $3, $4, 'Active')
      RETURNING reservation_id
    `, [spaceId, vehicleId, startAt, endAt]);

    const newResId = reservationInsert.rows[0].reservation_id;

    // --- STEP 5: UPDATE PARKING SPACE ---
    // This links the space to the reservation and triggers the 'Reserved' UI state
    await client.query(`
      UPDATE test.parkingspace 
      SET status = 'Reserved', upcoming_reservation_id = $1 
      WHERE space_id = $2
    `, [newResId, spaceId]);

    await client.query('COMMIT');
    res.status(200).json({ 
      success: true, 
      message: 'Reservation confirmed!',
      reservationId: newResId 
    });

  } catch (err) {
    await client.query('ROLLBACK');
    console.error("Booking Transaction Error:", err.message);

    // Handle the Exclusion Constraint (overlapping times) specifically
    let errorMessage = err.message;
    if (err.message.includes('exclude_overlapping_reservations')) {
      errorMessage = "This time slot is already booked for this space.";
    }

    res.status(500).json({ error: errorMessage });
  } finally {
    client.release();
  }
});

/**
 * 4. DELETE / CANCEL RESERVATION
 * Clears the reservation and resets the space status to Available.
 */
router.delete('/:id', authenticateToken, async (req, res) => {
  const { id } = req.params;
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    // Reset the space associated with this reservation
    await client.query(`
      UPDATE test.parkingspace 
      SET status = 'Available', upcoming_reservation_id = NULL 
      WHERE upcoming_reservation_id = $1
    `, [id]);

    // Delete the reservation record
    await client.query('DELETE FROM test.reservation WHERE reservation_id = $1', [id]);

    await client.query('COMMIT');
    res.json({ success: true, message: "Reservation cancelled." });
  } catch (err) {
    await client.query('ROLLBACK');
    res.status(500).json({ error: err.message });
  } finally {
    client.release();
  }
});

router.get('/by-plate', authenticateToken, async (req, res) => {
  const { plate } = req.query;
  const result = await pool.query(`
    SELECT r.*, v.plate_number, v.brand, v.model, v.color, vt.type_name as vehicle_type, ps.space_code
    FROM test.reservation r
    JOIN test.vehicle v ON r.vehicle_id = v.vehicle_id
    JOIN test.vehicle_types vt ON v.type_id = vt.type_id
    JOIN test.parkingspace ps ON r.space_id = ps.space_id
    WHERE v.plate_number = $1 AND r.status = 'Active'
    LIMIT 1
  `, [plate.toUpperCase()]);
  res.json({ reservation: result.rows[0] });
});

export default router;