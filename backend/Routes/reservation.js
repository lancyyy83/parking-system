import express from 'express';
import pool from '../db.js';
import { authenticateToken } from "./authmiddleware.js";

const router = express.Router();

/**
 * 1. GET ALL RESERVATIONS - FIXED
 */
router.get('/', authenticateToken, async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT 
        r.reservation_id AS id,
        v.plate_number AS "plateNumber",
        'Customer' AS name,                    -- Simplified (no owner_name column)
        vt.type_name AS "vehicleType",
        v.brand, 
        v.model, 
        v.color,
        r.start_at AS "startDate",
        r.end_at AS "endDate",
        ps.space_code AS "spaceCode",
        z.name AS "lotName",
        r.status,
        r.group_id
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
 * 2. GET AVAILABLE SPACES (unchanged)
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
 * 3. CREATE MULTI-PERIOD BOOKING
 */
router.post('/create', authenticateToken, async (req, res) => {
  const {
    plateNumber, name, brand, model, color, vehicleType,
    spaceId,
    periods,
    groupId
  } = req.body;

  if (!spaceId || !plateNumber) {
    return res.status(400).json({ error: "spaceId and plateNumber are required" });
  }

  const client = await pool.connect();
  let finalGroupId = groupId || `grp_${Date.now()}_${Math.random().toString(36).slice(2)}`;

  try {
    await client.query('BEGIN');

    // 1. Check space availability

    const spaceCheck = await client.query(`
      SELECT ps.status, r.end_at 
      FROM test.parkingspace ps
      LEFT JOIN test.reservation r ON ps.upcoming_reservation_id = r.reservation_id
      WHERE ps.space_id = $1
    `, [spaceId]);

    const space = spaceCheck.rows[0];

    // If it's reserved, but the reservation has expired, ALLOW THE CHECK-IN!
    if (space.status === 'Reserved' && space.end_at) {
      const isExpired = new Date() > new Date(space.end_at);
      if (!isExpired) {
        throw new Error("This space is still actively reserved.");
      }
      // If it IS expired, the code just ignores the 'Reserved' status and continues!
    } else if (space.status === 'Occupied') {
      throw new Error("There is currently a car parked in this space.");
    }

    // 2. Upsert vehicle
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
        VALUES ($1, $2, $3, $4, 
          (SELECT type_id FROM test.vehicle_types WHERE LOWER(type_name) = LOWER($5) LIMIT 1))
        RETURNING vehicle_id
      `, [plateNumber.toUpperCase(), brand || null, model || null, color || null, vehicleType || null]);
      vehicleId = newVehicle.rows[0].vehicle_id;
    }

    // 3. Prepare periods
    let bookingPeriods = Array.isArray(periods) && periods.length > 0
      ? periods
      : [{ startAt: req.body.startAt, endAt: req.body.endAt }];

    const newReservationIds = [];

    // Insert each period
    for (const p of bookingPeriods) {
      const startAtFinal = p.startAt || `${p.startDate}T${p.startTime}:00`;
      const endAtFinal = p.endAt || `${p.endDate || p.startDate}T${p.endTime}:00`;

      const resInsert = await client.query(`
        INSERT INTO test.reservation (space_id, vehicle_id, start_at, end_at, status, group_id)
        VALUES ($1, $2, $3, $4, 'Active', $5)
        RETURNING reservation_id
      `, [spaceId, vehicleId, startAtFinal, endAtFinal, finalGroupId]);

      newReservationIds.push(resInsert.rows[0].reservation_id);
    }

    // 4. Update parking space status
    await client.query(`
      UPDATE test.parkingspace 
      SET status = 'Reserved', upcoming_reservation_id = $1 
      WHERE space_id = $2
    `, [newReservationIds[0], spaceId]);

    await client.query('COMMIT');

    res.json({
      success: true,
      message: `${bookingPeriods.length} reservation(s) created!`,
      groupId: finalGroupId,
      count: bookingPeriods.length
    });

  } catch (err) {
    await client.query('ROLLBACK');
    console.error("Create Booking Error:", err.message);

    let msg = err.message;
    if (err.message.includes('check_reservation_dates')) {
      msg = "End time must be after start time for all periods.";
    } else if (err.message.includes('exclude_overlapping_reservations')) {
      msg = "Time slot overlaps with an existing active reservation.";
    } else if (err.message.includes('space is no longer available')) {
      msg = "This parking space is no longer available.";
    }

    res.status(400).json({ error: msg });
  } finally {
    client.release();
  }
});

/**
 * 4. DELETE RESERVATION
 */
router.patch('/cancel/:id', authenticateToken, async (req, res) => {
  const { id } = req.params;

  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    // 1. Mark reservation as cancelled
    await client.query(`
      UPDATE test.reservation
      SET status = 'Cancelled'
      WHERE reservation_id = $1
    `, [id]);

    // 2. Free parking space ONLY if no other active reservations exist
    const spaceCheck = await client.query(`
      SELECT space_id FROM test.reservation
      WHERE reservation_id = $1
    `, [id]);

    const spaceId = spaceCheck.rows[0]?.space_id;

    const activeCheck = await client.query(`
      SELECT COUNT(*) FROM test.reservation
      WHERE space_id = $1 AND status = 'Active'
    `, [spaceId]);

    if (parseInt(activeCheck.rows[0].count) === 0) {
      await client.query(`
        UPDATE test.parkingspace
        SET status = 'Available', upcoming_reservation_id = NULL
        WHERE space_id = $1
      `, [spaceId]);
    }

    await client.query('COMMIT');

    res.json({
      success: true,
      message: "Reservation cancelled (soft delete)"
    });

  } catch (err) {
    await client.query('ROLLBACK');
    res.status(500).json({ error: err.message });
  } finally {
    client.release();
  }
});

/**
 * GET RESERVATION BY PLATE (For Check-In Auto-Lock)
 */
router.get('/by-plate', authenticateToken, async (req, res) => {
  const { plate } = req.query;

  if (!plate) {
    return res.status(400).json({ error: "Plate parameter is required" });
  }

  try {
    // We strictly look for 'Active' status and check the 30-minute window
    const query = `
      SELECT 
        r.reservation_id,
        r.space_id,
        r.start_at,
        r.end_at AS end_time,
        v.plate_number,
        v.brand,
        v.model,
        v.color,
        vt.type_name AS vehicle_type,
        ps.space_code,
        ps.lot_id
      FROM test.reservation r
      JOIN test.vehicle v ON r.vehicle_id = v.vehicle_id
      LEFT JOIN test.vehicle_types vt ON v.type_id = vt.type_id
      JOIN test.parkingspace ps ON r.space_id = ps.space_id
      WHERE v.plate_number = $1 
        AND r.status = 'Active' 
        AND r.start_at <= NOW() + INTERVAL '30 minutes'
        AND r.end_at >= NOW()
      ORDER BY r.start_at ASC 
      LIMIT 1
    `;
    
    const result = await pool.query(query, [plate.toUpperCase()]);

    if (result.rows.length > 0) {
      res.json({ reservation: result.rows[0] });
    } else {
      // Return null instead of an error so the frontend knows it's just a normal walk-in
      res.json({ reservation: null }); 
    }
  } catch (err) {
    console.error("By-Plate Lookup Error:", err.message);
    res.status(500).json({ error: "Failed to look up reservation" });
  }
});

/**
 * 5. UPDATE RESERVATION (NEW)
 */

router.patch('/:id', authenticateToken, async (req, res) => {
  const { id } = req.params;
  const {
    plateNumber, brand, model, color, vehicleType,
    startAt, endAt
  } = req.body;

  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    // update reservation times
    await client.query(`
      UPDATE test.reservation
      SET start_at = $1,
          end_at = $2
      WHERE reservation_id = $3
    `, [startAt, endAt, id]);

    // update vehicle info
    await client.query(`
      UPDATE test.vehicle
      SET brand = $1,
          model = $2,
          color = $3,
          type_id = (
            SELECT type_id FROM test.vehicle_types
            WHERE LOWER(type_name) = LOWER($4)
            LIMIT 1
          )
      WHERE plate_number = $5
    `, [brand, model, color, vehicleType, plateNumber]);

    await client.query('COMMIT');

    res.json({ success: true, message: "Reservation updated" });

  } catch (err) {
    await client.query('ROLLBACK');
    res.status(500).json({ error: err.message });
  } finally {
    client.release();
  }
});

/**
 * 6. RESTORE RESERVATION (NEW - Undelete)
 */
router.patch('/restore/:id', authenticateToken, async (req, res) => {
  const { id } = req.params;

  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    await client.query(`
      UPDATE test.reservation
      SET status = 'Active'
      WHERE reservation_id = $1
    `, [id]);

    // optionally restore space
    const space = await client.query(`
      SELECT space_id FROM test.reservation WHERE reservation_id = $1
    `, [id]);

    const spaceId = space.rows[0]?.space_id;

    await client.query(`
      UPDATE test.parkingspace
      SET status = 'Reserved'
      WHERE space_id = $1
    `, [spaceId]);

    await client.query('COMMIT');

    res.json({ success: true, message: "Restored successfully" });

  } catch (err) {
    await client.query('ROLLBACK');
    res.status(500).json({ error: err.message });
  } finally {
    client.release();
  }
});

export default router;