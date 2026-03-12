import express from 'express';
import pool from '../db.js';
import { randomUUID } from 'crypto';

// 1. 👇 IMPORT THE MIDDLEWARE
import { authenticateToken } from "./authmiddleware.js"; 

const router = express.Router();

/**
 * 1. VEHICLES
 * Get all vehicles or filter by plate number
 */
router.get('/vehicles', authenticateToken, async (req, res) => {
  const { plate } = req.query;
  try {
    if (plate) {
      const result = await pool.query('SELECT * FROM vehicle WHERE plate_number = $1', [plate]);
      return res.json(result.rows);
    }
    const result = await pool.query('SELECT * FROM vehicle ORDER BY plate_number');
    res.json(result.rows);
  } catch (err) {
    console.error('Error fetching vehicles:', err);
    res.status(500).json({ error: 'Failed to fetch vehicles' });
  }
});

/**
 * POST /entry
 * Lightweight endpoint to create an Entry event with a generated session_id.
 */
// 2. 👇 ADD MIDDLEWARE HERE
router.post('/entry', authenticateToken, async (req, res) => {
  const { vehicle_id, space_id } = req.body;
  if (!vehicle_id || !space_id) return res.status(400).json({ error: 'vehicle_id and space_id are required' });

  // 👇 Grab the ID from the token
  const userId = req.user?.user_id || req.user?.id; 

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    
    // 3. 👇 WHISPER THE ID TO POSTGRESQL FOR THIS TRANSACTION
    if (userId) {
        await client.query(`SET LOCAL myapp.current_user_id = '${userId}'`);
    }

    const sessionId = randomUUID();

    await client.query(
      'INSERT INTO checkinevent (reservation_id, vehicle_id, event_type, occurred_at, space_id, session_id) VALUES ($1,$2,$3,NOW(),$4,$5)',
      [null, vehicle_id, 'Entry', space_id, sessionId]
    );

    await client.query('UPDATE parkingspace SET status = $1 WHERE space_id = $2', ['Occupied', space_id]);

    await client.query('COMMIT');
    res.status(201).json({ success: true, session_id: sessionId });
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Entry endpoint error:', err);
    res.status(500).json({ error: 'Failed to create entry' });
  } finally {
    client.release();
  }
});

/**
 * 2. PARKING LOTS
 */
router.get('/parkinglots', authenticateToken, async (req, res) => {
  try {
    const lots = await pool.query('SELECT * FROM parkinglot ORDER BY lot_id');
    const spaces = await pool.query('SELECT * FROM parkingspace ORDER BY space_id');

    const lotsWithSpaces = lots.rows.map((lot) => ({
      ...lot,
      spaces: spaces.rows.filter(s => String(s.lot_id) === String(lot.lot_id)),
    }));

    res.json(lotsWithSpaces);
  } catch (err) {
    console.error('Error fetching lots:', err);
    res.status(500).json({ error: 'Failed to fetch parking lots' });
  }
});

/**
 * 3. PARKING SPACES
 */
router.get('/parkingspaces', authenticateToken, async (req, res) => {
  const { available, space_type } = req.query;
  try {
    let sql = 'SELECT * FROM parkingspace';
    const clauses = [];
    const params = [];

    if (available === 'true') {
      clauses.push(`status = $${params.length + 1}`);
      params.push('Available');
    }
    if (space_type) {
      clauses.push(`space_type = $${params.length + 1}`);
      params.push(space_type);
    }
    
    if (clauses.length) sql += ' WHERE ' + clauses.join(' AND ');
    sql += ' ORDER BY space_id';

    const result = await pool.query(sql, params);
    res.json(result.rows);
  } catch (err) {
    console.error('Error fetching spaces:', err);
    res.status(500).json({ error: 'Failed to fetch parkingspaces' });
  }
});

/**
 * 4. UPDATE SPACE STATUS
 */
// 4. 👇 ADD MIDDLEWARE HERE
router.patch('/parkingspace/:id', authenticateToken, async (req, res) => {
  const { id } = req.params;
  const { status } = req.body;

  if (!status) {
    return res.status(400).json({ error: 'Status is required' });
  }

  try {
    const result = await pool.query(
      'UPDATE parkingspace SET status = $1 WHERE space_id = $2 RETURNING *',
      [status, id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Space not found' });
    }

    res.json(result.rows[0]);
  } catch (err) {
    console.error('PATCH error:', err);
    res.status(500).json({ error: 'Database update failed' });
  }
});

/**
 * 5. CHECK-IN EVENT (Transaction with Strict Validation)
 */
// 5. 👇 ADD MIDDLEWARE HERE
router.post('/checkinevent', authenticateToken, async (req, res) => {
  const { vehicle, space_id, event_type, reservation_id } = req.body; 

  if (!vehicle?.plate_number || !space_id) {
    return res.status(400).json({ error: 'Missing required fields' });
  }

  // 👇 Grab the ID from the token
  const userId = req.user?.user_id || req.user?.id;

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // 6. 👇 WHISPER THE ID TO POSTGRESQL FOR THIS TRANSACTION
    if (userId) {
        await client.query(`SET LOCAL myapp.current_user_id = '${userId}'`);
    }

    // 1. GET SLOT STATUS AND ALLOWED TYPE
    const spaceCheck = await client.query(
      `SELECT ps.status, pl.vehicle_type AS allowed_type 
       FROM public.parkingspace ps
       JOIN public.parkinglot pl ON ps.lot_id = pl.lot_id
       WHERE ps.space_id = $1`,
      [space_id]
    );

    if (spaceCheck.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'Parking space not found.' });
    }

    const { status, allowed_type } = spaceCheck.rows[0];

    if (status !== 'Available' && status !== 'Reserved') {
      await client.query('ROLLBACK');
      return res.status(400).json({ error: `You cannot park here. Space is already ${status.toLowerCase()}.` });
    }

    // 2. FIND TRUE VEHICLE TYPE FROM DB (The Security Fix)
    const vehicleRes = await client.query('SELECT vehicle_id, vehicle_type FROM public.vehicle WHERE plate_number = $1', [vehicle.plate_number]);
    
    let vehicle_id;
    let actualVehicleType;

    if (vehicleRes.rows.length > 0) {
      // Vehicle exists: Ignore the frontend, use the DB's truth
      vehicle_id = vehicleRes.rows[0].vehicle_id;
      actualVehicleType = vehicleRes.rows[0].vehicle_type;

      // Double Parking Check
      const activeCheck = await client.query(
        `SELECT checkin_id FROM public.checkinevent e1
         WHERE vehicle_id = $1 AND event_type = 'Entry' 
         AND NOT EXISTS (SELECT 1 FROM public.checkinevent e2 WHERE e2.session_id = e1.session_id AND e2.event_type = 'Exit')`,
        [vehicle_id]
      );

      if (activeCheck.rows.length > 0) {
        await client.query('ROLLBACK');
        return res.status(400).json({ error: `Action Denied: Vehicle ${vehicle.plate_number} is already parked inside.` });
      }

    } else {
      // New Vehicle: Use the frontend's provided type and insert it
      actualVehicleType = vehicle.vehicle_type;
      
      const insertV = await client.query(
        'INSERT INTO public.vehicle (plate_number, brand, model, color, vehicle_type) VALUES ($1,$2,$3,$4,$5) RETURNING vehicle_id',
        [vehicle.plate_number, vehicle.brand || '', vehicle.model || '', vehicle.color || null, actualVehicleType]
      );
      vehicle_id = insertV.rows[0].vehicle_id;
    }

    // 3. STRICT TYPE VALIDATION (Using the actualVehicleType we verified above)
    const normalizedAllowed = String(allowed_type).trim().toLowerCase();
    const normalizedInput = String(actualVehicleType).trim().toLowerCase();

    if (normalizedAllowed !== normalizedInput) {
      await client.query('ROLLBACK');
      return res.status(400).json({ 
        error: `Access Denied: You cannot park a ${actualVehicleType} in a zone restricted to ${allowed_type}s.` 
      });
    }

    // 4. EXECUTE CHECK-IN
    const sessionId = randomUUID();
    await client.query(
      `INSERT INTO public.checkinevent (reservation_id, vehicle_id, event_type, occurred_at, space_id, session_id) 
       VALUES ($1, $2, 'Entry', NOW(), $3, $4)`,
      [reservation_id ?? null, vehicle_id, space_id, sessionId]
    );

    // If this check-in is tied to a reservation, mark it as checked in.
    if (reservation_id != null) {
      await client.query(
        `UPDATE public.reservation
         SET status = 'CheckedIn'
         WHERE reservation_id = $1`,
        [reservation_id]
      )
    }

    await client.query('UPDATE public.parkingspace SET status = $1 WHERE space_id = $2', ['Occupied', space_id]);

    await client.query('COMMIT');
    res.status(201).json({ success: true, session_id: sessionId });

  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Check-in error:', err);
    res.status(500).json({ error: 'Server error during check-in.' });
  } finally {
    client.release();
  }
});

router.get('/health', (req, res) => res.json({ status: 'ok' }));

export default router;