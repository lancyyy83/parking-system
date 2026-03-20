import express from 'express';
import pool from '../db.js';
// Note: In Postgres, it's better to let the DB generate IDs or use 
// the serial PRIMARY KEYs defined in your schema rather than randomUUID.
import { authenticateToken } from "./authmiddleware.js"; 

const router = express.Router();

// HELPER: Set Search Path to 'test' for every request if not handled in db.js
router.use(async (req, res, next) => {
  try {
    await pool.query('SET search_path TO test, public');
    next();
  } catch (err) {
    next(err);
  }
});

/**
 * 1. VEHICLES
 */
router.get('/vehicles', authenticateToken, async (req, res) => {
  const { plate } = req.query;
  try {
    let query = `
      SELECT v.*, vt.type_name as vehicle_type 
      FROM vehicle v
      JOIN vehicle_types vt ON v.type_id = vt.type_id
    `;
    const params = [];

    if (plate) {
      query += ' WHERE v.plate_number = $1';
      params.push(plate);
    }
    
    const result = await pool.query(query, params);
    res.json(result.rows);
  } catch (err) {
    console.error('Error fetching vehicles:', err);
    res.status(500).json({ error: 'Failed to fetch vehicles' });
  }
});

/**
 * 2. PARKING LOTS (With Nested Spaces)
 */
router.get('/parkinglots', authenticateToken, async (req, res) => {
  try {
    const query = `
      SELECT pl.*, ht.name as tenant_name
      FROM parkinglot pl
      LEFT JOIN hospital_tenant ht ON pl.exclusive_tenant_id = ht.tenant_id
      ORDER BY pl.lot_id
    `;
    const lots = await pool.query(query);
    const spaces = await pool.query('SELECT * FROM parkingspace ORDER BY space_id');

    const lotsWithSpaces = lots.rows.map((lot) => ({
      ...lot,
      spaces: spaces.rows.filter(s => s.lot_id === lot.lot_id),
    }));

    res.json(lotsWithSpaces);
  } catch (err) {
    console.error('Error fetching lots:', err);
    res.status(500).json({ error: 'Failed to fetch parking lots' });
  }
});

/**
 * 3. CHECK-IN EVENT (Refactored for parking_session table)
 */
router.post('/checkinevent', authenticateToken, async (req, res) => {
  const { vehicle, space_id, reservation_id } = req.body; 

  if (!vehicle?.plate_number || !space_id) {
    return res.status(400).json({ error: 'Missing required fields: plate_number and space_id' });
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // 1. Resolve Vehicle Type ID (e.g., 'Car' -> type_id)
    const typeRes = await client.query('SELECT type_id FROM vehicle_types WHERE LOWER(type_name) = LOWER($1)', [vehicle.vehicle_type]);
    if (typeRes.rows.length === 0) throw new Error(`Invalid vehicle type: ${vehicle.vehicle_type}`);
    const typeId = typeRes.rows[0].type_id;

    // 2. Find or Create Vehicle
    let vehicleRes = await client.query('SELECT vehicle_id FROM vehicle WHERE plate_number = $1', [vehicle.plate_number]);
    let vehicle_id;

    if (vehicleRes.rows.length > 0) {
      vehicle_id = vehicleRes.rows[0].vehicle_id;
      // Update details if provided
      await client.query(
        'UPDATE vehicle SET brand = COALESCE($1, brand), model = COALESCE($2, model), color = COALESCE($3, color) WHERE vehicle_id = $4',
        [vehicle.brand, vehicle.model, vehicle.color, vehicle_id]
      );
    } else {
      const insertV = await client.query(
        'INSERT INTO vehicle (plate_number, brand, model, color, type_id) VALUES ($1,$2,$3,$4,$5) RETURNING vehicle_id',
        [vehicle.plate_number, vehicle.brand || '', vehicle.model || '', vehicle.color || '', typeId]
      );
      vehicle_id = insertV.rows[0].vehicle_id;
    }

    // 3. Create Parking Session
    const sessionRes = await client.query(
      `INSERT INTO parking_session (vehicle_id, space_id, reservation_id, status) 
       VALUES ($1, $2, $3, 'Active') RETURNING session_id`,
      [vehicle_id, space_id, reservation_id || null]
    );
    const sessionId = sessionRes.rows[0].session_id;

    // 4. Update Space Status and link the session (Circular Ref logic)
    await client.query(
      'UPDATE parkingspace SET status = $1, current_session_id = $2 WHERE space_id = $3',
      ['Occupied', sessionId, space_id]
    );

    await client.query('COMMIT');
    res.status(201).json({ success: true, session_id: sessionId });

  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Check-in error:', err);
    res.status(500).json({ error: err.message });
  } finally {
    client.release();
  }
});

/**
 * 4. GET ACTIVE SESSIONS (For Dashboard & Map)
 */
router.get('/parking/active-sessions', authenticateToken, async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT 
          ps.space_code AS slot,
          v.plate_number AS "plateNumber",
          vt.type_name AS "vehicleType",
          v.brand,
          v.model,
          v.color,
          s.entry_time AS "entryTime"
      FROM parkingspace ps
      JOIN parking_session s ON ps.current_session_id = s.session_id
      JOIN vehicle v ON s.vehicle_id = v.vehicle_id
      JOIN vehicle_types vt ON v.type_id = vt.type_id
      WHERE s.status = 'Active' AND s.exit_time IS NULL
      ORDER BY s.entry_time DESC
    `);
    
    res.json(result.rows);
  } catch (error) {
    console.error("Error fetching active sessions:", error);
    res.status(500).json({ error: 'Failed to fetch active sessions' });
  }
});

/**
 * 5. AI-BRIDGE (LPR Detection)
 */
router.post('/ai-entry', async (req, res) => {
    const { plateNumber } = req.body;
    if (!plateNumber) return res.status(400).json({ error: 'No plate detected' });

    const client = await pool.connect();
    try {
        await client.query('BEGIN');

        // 1. Find an available space
        const spaceQuery = await client.query(
            "SELECT space_id FROM parkingspace WHERE status = 'Available' AND space_type = 'General' LIMIT 1"
        );

        if (spaceQuery.rows.length === 0) return res.status(404).json({ error: 'Lot Full' });
        const space_id = spaceQuery.rows[0].space_id;

        // 2. Resolve 'Car' type_id
        const typeRes = await client.query("SELECT type_id FROM vehicle_types WHERE type_name = 'Car'");
        const typeId = typeRes.rows[0].type_id;

        // 3. Find or Create Vehicle
        let vRes = await client.query('SELECT vehicle_id FROM vehicle WHERE plate_number = $1', [plateNumber.toUpperCase()]);
        let vehicle_id;

        if (vRes.rows.length === 0) {
            const newV = await client.query(
                'INSERT INTO vehicle (plate_number, type_id, brand) VALUES ($1, $2, $3) RETURNING vehicle_id',
                [plateNumber.toUpperCase(), typeId, 'AI-Detected']
            );
            vehicle_id = newV.rows[0].vehicle_id;
        } else {
            vehicle_id = vRes.rows[0].vehicle_id;
        }

        // 4. Create Session
        const sessionRes = await client.query(
            "INSERT INTO parking_session (vehicle_id, space_id, status) VALUES ($1, $2, 'Active') RETURNING session_id",
            [vehicle_id, space_id]
        );
        const sessionId = sessionRes.rows[0].session_id;

        // 5. Update Space
        await client.query('UPDATE parkingspace SET status = $1, current_session_id = $2 WHERE space_id = $3', ['Occupied', sessionId, space_id]);

        await client.query('COMMIT');
        res.status(201).json({ success: true, plate: plateNumber, space: space_id });
    } catch (err) {
        await client.query('ROLLBACK');
        res.status(500).json({ error: 'AI automation failed' });
    } finally {
        client.release();
    }
});

export default router;