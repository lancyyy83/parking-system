import express from 'express';
import pool from '../db.js';
import { authenticateToken } from "./authmiddleware.js"; 

const router = express.Router();

// SEARCH VEHICLES
router.get('/vehicles', authenticateToken, async (req, res) => {
  const { plate } = req.query;
  try {
    const result = await pool.query(`
      SELECT v.*, vt.type_name as vehicle_type 
      FROM test.vehicle v
      JOIN test.vehicle_types vt ON v.type_id = vt.type_id
      WHERE v.plate_number = $1
    `, [plate?.toUpperCase()]);
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: 'Vehicle search failed' });
  }
});

// MANUAL CHECK-IN (Updated to handle Reservations)
router.post('/event', authenticateToken, async (req, res) => {
  const { vehicle, space_id, reservation_id } = req.body; 
  const client = await pool.connect();
  
  try {
    await client.query('BEGIN');

    // 1. Resolve Vehicle Type ID
    const typeRes = await client.query(
      'SELECT type_id FROM test.vehicle_types WHERE LOWER(type_name) = LOWER($1)', 
      [vehicle.vehicle_type || 'Car']
    );
    const typeId = typeRes.rows[0]?.type_id || 1;

    // 2. UPSERT Vehicle
    const vehicleUpsert = await client.query(`
      INSERT INTO test.vehicle (plate_number, type_id, brand, model, color)
      VALUES ($1, $2, $3, $4, $5)
      ON CONFLICT (plate_number) 
      DO UPDATE SET 
        brand = COALESCE(EXCLUDED.brand, test.vehicle.brand),
        model = COALESCE(EXCLUDED.model, test.vehicle.model),
        color = COALESCE(EXCLUDED.color, test.vehicle.color)
      RETURNING vehicle_id
    `, [vehicle.plate_number.toUpperCase(), typeId, vehicle.brand, vehicle.model, vehicle.color]);

    const vehicle_id = vehicleUpsert.rows[0].vehicle_id;

    // 3. Create Session
    const session = await client.query(
      'INSERT INTO test.parking_session (vehicle_id, space_id, entry_time) VALUES ($1, $2, NOW()) RETURNING session_id', 
      [vehicle_id, space_id]
    );
    const session_id = session.rows[0].session_id;
    
    // 4. Update Space Status
    await client.query(
      `UPDATE test.parkingspace 
       SET status = 'Occupied', 
           current_session_id = $1, 
           upcoming_reservation_id = NULL 
       WHERE space_id = $2`, 
      [session_id, space_id]
    );

    // 5. IF RESERVATION EXISTS: Mark it as Completed
    if (reservation_id) {
      await client.query(
        "UPDATE test.reservation SET status = 'Completed' WHERE reservation_id = $1",
        [reservation_id]
      );
    }

    await client.query('COMMIT');
    res.status(201).json({ success: true, session_id });
  } catch (err) {
    await client.query('ROLLBACK');
    console.error("Check-in Error:", err.message);
    res.status(500).json({ error: err.message });
  } finally {
    client.release();
  }
});

// GET ALL VEHICLE TYPES
router.get('/vehicle-types', authenticateToken, async (req, res) => {
  try {
    // Aliasing type_name to 'name' to match what the frontend CheckIn.tsx expects
    const result = await pool.query(`
      SELECT type_id, type_name AS name 
      FROM test.vehicle_types 
      ORDER BY type_id ASC
    `);
    
    res.json(result.rows);
  } catch (err) {
    console.error("Error fetching vehicle types:", err.message);
    res.status(500).json({ error: 'Failed to fetch vehicle types' });
  }
});

export default router;