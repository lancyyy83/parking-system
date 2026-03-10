import express from 'express';
import pool from '../db.js';
import { randomUUID } from 'crypto';


const router = express.Router();

/**
 * 1. VEHICLES
 * Get all vehicles or filter by plate number
 */
router.get('/vehicles', async (req, res) => {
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
 * Body: { vehicle_id, space_id }
 */
router.post('/entry', async (req, res) => {
  const { vehicle_id, space_id } = req.body;
  if (!vehicle_id || !space_id) return res.status(400).json({ error: 'vehicle_id and space_id are required' });

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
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
 * Get all lots with their associated spaces nested inside
 */
router.get('/parkinglots', async (req, res) => {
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
 * Get list of spaces with optional status filters
 */
router.get('/parkingspaces', async (req, res) => {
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
 * 4. UPDATE SPACE STATUS (The Missing Fix)
 * This handles the "reserve" and "release" logic from your frontend
 */
router.patch('/parkingspace/:id', async (req, res) => {
  const { id } = req.params;
  const { status } = req.body;

  if (!status) {
    return res.status(400).json({ error: 'Status is required' });
  }

  try {
    // Note: space_id is the primary key in your DB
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
 * 5. CHECK-IN EVENT (Transaction)
 * Finalizes the check-in by logging the event and ensuring space is Occupied
 */
/**
 * 5. CHECK-IN EVENT (Transaction)
 */
router.post('/checkinevent', async (req, res) => {
  const { vehicle, space_id, event_type } = req.body; // Removed occurred_at from body
  
  if (!vehicle?.plate_number || !space_id || !event_type) {
    return res.status(400).json({ error: 'Missing required fields' });
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // 5a. Find or create vehicle
    const vehicleRes = await client.query('SELECT vehicle_id FROM vehicle WHERE plate_number = $1', [vehicle.plate_number]);
    let vehicle_id;
    
    if (vehicleRes.rows.length > 0) {
      vehicle_id = vehicleRes.rows[0].vehicle_id;
    } else {
      const insertV = await client.query(
        'INSERT INTO vehicle (plate_number, brand, model, color, vehicle_type) VALUES ($1,$2,$3,$4,$5) RETURNING vehicle_id',
        [vehicle.plate_number, vehicle.brand || '', vehicle.model || '', vehicle.color || null, vehicle.vehicle_type || 'Car']
      );
      vehicle_id = insertV.rows[0].vehicle_id;
    }

    // 5b. Insert the Check-In Event
    const sessionId = randomUUID();
    const insertEvent = await client.query(
      `INSERT INTO checkinevent 
       (reservation_id, vehicle_id, event_type, occurred_at, space_id, session_id) 
       VALUES ($1, $2, $3, NOW(), $4, $5) 
       RETURNING *`,
      [null, vehicle_id, event_type, space_id, sessionId]
    );

    // 5c. Update Space status
    await client.query('UPDATE parkingspace SET status = $1 WHERE space_id = $2', ['Occupied', space_id]);

    await client.query('COMMIT');
    
    // Return the session_id so React can track it
    res.status(201).json({ 
      success: true, 
      checkin: insertEvent.rows[0],
      session_id: sessionId 
    });
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Transaction Error:', err);
    res.status(500).json({ error: 'Check-in transaction failed' });
  } finally {
    client.release();
  }
});

// Update parking space status
router.patch('/parkingspace/:id', async (req, res) => {
  const { id } = req.params;
  const { status } = req.body;
  if (!status) return res.status(400).json({ error: 'Missing status' });
  try {
    const result = await pool.query('UPDATE parkingspace SET status = $1 WHERE space_id = $2 RETURNING *', [status, id]);
    if (result.rows.length === 0) return res.status(404).json({ error: 'Space not found' });
    res.json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to update space' });
  }
});

router.get('/health', (req, res) => res.json({ status: 'ok' }));

export default router;
