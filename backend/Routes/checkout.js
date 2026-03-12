import express from 'express';
import pool from '../db.js';
import { authenticateToken } from "./authmiddleware.js";

const router = express.Router();

/**
 * GET: All vehicles currently in the lot
 * Optimized to fetch only what the UI needs for the list and live calculation.
 */
router.get('/parked-vehicles',authenticateToken, async (req, res) => {
  try {
    const query = `
      SELECT 
        v.vehicle_id AS "vehicleId",
        v.plate_number AS "plateNumber",
        v.brand,
        v.model,
        v.vehicle_type AS "vehicleType",
        ps.space_id AS "spaceId",
        ps.space_code AS slot,
        ce.session_id AS "sessionId",
        ce.occurred_at AS "entryTime",
        r.base_rate AS "baseRate",
        r.hourly_rate AS "hourlyRate"
      FROM checkinevent ce
      JOIN vehicle v ON ce.vehicle_id = v.vehicle_id
      JOIN parkingspace ps ON ce.space_id = ps.space_id 
      JOIN vehicle_types vt ON v.vehicle_type = vt.type_name
      JOIN rates r ON vt.type_id = r.type_id
      WHERE ce.event_type = 'Entry' 
      AND ps.status = 'Occupied'
      AND NOT EXISTS (
          SELECT 1 FROM checkinevent x 
          WHERE x.session_id = ce.session_id AND x.event_type = 'Exit'
      )
      ORDER BY ce.occurred_at DESC;
    `;
    const result = await pool.query(query);
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: "Database error fetching parked vehicles" });
  }
});

/**
 * POST: Process Checkout
 * Handled via a Transaction to ensure data integrity.
 */
router.post('/process', authenticateToken, async (req, res) => {
  const { vehicleId, spaceId, sessionId, paymentMethod } = req.body;
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    // 1. Insert Exit Event (Trigger calculates total_fee here)
    const exitRes = await client.query(
      `INSERT INTO checkinevent (vehicle_id, space_id, session_id, event_type, occurred_at) 
       VALUES ($1, $2, $3, 'Exit', NOW()) 
       RETURNING checkin_id, total_fee, duration_minutes`,
      [vehicleId, spaceId, sessionId]
    );

    const { checkin_id, total_fee } = exitRes.rows[0];

    // 2. Record Payment
    await client.query(
      `INSERT INTO payments (checkin_id, amount_paid, payment_method) VALUES ($1, $2, $3)`,
      [checkin_id, total_fee, paymentMethod || 'Cash']
    );

    // 3. Free the Space
    await client.query('UPDATE parkingspace SET status = $1 WHERE space_id = $2', ['Available', spaceId]);

    await client.query('COMMIT');
    res.json({ success: true, fee: total_fee });
  } catch (err) {
    await client.query('ROLLBACK');
    res.status(500).json({ error: err.message });
  } finally {
    client.release();
  }
});

export default router;