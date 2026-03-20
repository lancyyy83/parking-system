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

// MANUAL CHECK-IN
router.post('/event', authenticateToken, async (req, res) => {
  const { vehicle, space_id } = req.body; 
  const client = await pool.connect();
  
  try {
    await client.query('BEGIN');

    // 1. Resolve Vehicle Type ID
    const typeRes = await client.query(
      'SELECT type_id FROM test.vehicle_types WHERE LOWER(type_name) = LOWER($1)', 
      [vehicle.vehicle_type || 'Car']
    );
    const typeId = typeRes.rows[0]?.type_id || 1;

    // 2. UPSERT Vehicle (Insert or Update if exists)
    // This prevents "Double Vehicle" entries if two requests hit at once.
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

    // 3. Check if this vehicle already has an ACTIVE session
    // This prevents "Double Session" entries.
    const activeCheck = await client.query(
      'SELECT session_id FROM test.parking_session WHERE vehicle_id = $1 AND exit_time IS NULL',
      [vehicle_id]
    );

    if (activeCheck.rows.length > 0) {
       // If they are already parked, just commit and return success 
       // to prevent duplicate rows.
       await client.query('COMMIT');
       return res.status(200).json({ success: true, message: 'Vehicle already checked in' });
    }

    // 4. Create Session & Update Space
    const session = await client.query(
      'INSERT INTO test.parking_session (vehicle_id, space_id) VALUES ($1, $2) RETURNING session_id', 
      [vehicle_id, space_id]
    );
    
    await client.query(
      'UPDATE test.parkingspace SET status = $1, current_session_id = $2 WHERE space_id = $3', 
      ['Occupied', session.rows[0].session_id, space_id]
    );

    await client.query('COMMIT');
    res.status(201).json({ success: true });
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