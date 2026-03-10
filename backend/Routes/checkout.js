import express from 'express';
import pool from '../db.js'; 
import { randomUUID } from 'crypto';

const router = express.Router();

/**
 * GET /api/checkout/parked-vehicles
 * Purpose: Returns all vehicles currently occupying a slot.
 */
router.get('/parked-vehicles', async (req, res) => {
  try {
    const query = `
      SELECT DISTINCT ON (v.vehicle_id)
        v.vehicle_id AS id,
        v.plate_number AS "plateNumber",
        v.brand,
        v.model,
        ps.space_code AS slot,
        ps.space_id AS "spaceId",
        ce.occurred_at AS "entryTime"
      FROM checkinevent ce
      JOIN vehicle v ON ce.vehicle_id = v.vehicle_id
      -- THE FIX: Precisely link the event to the exact space using space_id
      JOIN parkingspace ps ON ce.space_id = ps.space_id 
      WHERE ce.event_type = 'Entry'
      AND ps.status = 'Occupied'
      AND NOT EXISTS (
          SELECT 1 FROM checkinevent ce2 
          WHERE ce2.vehicle_id = v.vehicle_id 
          AND ce2.event_type = 'Exit' 
          AND ce2.occurred_at > ce.occurred_at
      )
      ORDER BY v.vehicle_id, ce.occurred_at DESC;
    `;
    const result = await pool.query(query);
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Database query failed" });
  }
});

/**
 * POST /api/checkout/process
 * Purpose: Logs exit and frees the parking slot.
 */
router.post('/process', async (req, res) => {
  const { vehicleId, spaceId } = req.body;

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // 1. Insert Exit Event (use the same session_id as its Entry if available)
    const resSession = await client.query(
      `SELECT session_id FROM checkinevent WHERE vehicle_id = $1 AND space_id = $2 AND event_type = 'Entry' ORDER BY occurred_at DESC LIMIT 1`,
      [vehicleId, spaceId]
    );
    const sessionId = (resSession.rows[0] && resSession.rows[0].session_id) ? resSession.rows[0].session_id : randomUUID();

    await client.query(
      'INSERT INTO checkinevent (vehicle_id, space_id, event_type, occurred_at, session_id) VALUES ($1, $2, $3, NOW(), $4)',
      [vehicleId, spaceId, 'Exit', sessionId]
    );

    // 2. Set Space to Available
    await client.query(
      'UPDATE parkingspace SET status = $1 WHERE space_id = $2',
      ['Available', spaceId]
    );

    await client.query('COMMIT');
    res.status(200).json({ success: true });
  } catch (err) {
    await client.query('ROLLBACK');
    console.error("Transaction Error:", err);
    res.status(500).json({ error: "Checkout transaction failed" });
  } finally {
    client.release();
  }
});

export default router;