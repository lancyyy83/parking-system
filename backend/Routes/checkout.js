import express from 'express';
import pool from '../db.js';
import { randomUUID } from 'crypto';

const router = express.Router();

/**
 * GET: All vehicles currently in the lot + their specific rates
 * This allows the frontend to calculate a "Live Fee" based on real DB values.
 */
router.get('/parked-vehicles', async (req, res) => {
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
      -- Ensure vehicle hasn't already checked out
      AND NOT EXISTS (
          SELECT 1 FROM checkinevent x 
          WHERE x.session_id = ce.session_id 
          AND x.event_type = 'Exit'
      )
      ORDER BY ce.occurred_at DESC;
    `;
    const result = await pool.query(query);
    res.json(result.rows);
  } catch (err) {
    console.error("Fetch Error:", err);
    res.status(500).json({ error: "Could not retrieve parked vehicles." });
  }
});

/**
 * POST: Finalize Checkout
 * 1. Creates Exit Record
 * 2. Captures Fee/Duration from Trigger
 * 3. Records Payment
 * 4. Frees Parking Slot
 */
router.post('/process', async (req, res) => {
  const { vehicleId, spaceId, sessionId, paymentMethod, cashierId } = req.body;

  // Basic Validation
  if (!vehicleId || !spaceId || !sessionId) {
    return res.status(400).json({ error: "Incomplete checkout data provided." });
  }

  const client = await pool.connect();

  try {
    // Start Transaction: All steps must succeed or none will.
    await client.query('BEGIN');

    // 1. Insert Exit Event
    // The trigger 'trg_calculate_fee' in your DB fills total_fee and duration_minutes automatically
    const exitRes = await client.query(
      `INSERT INTO checkinevent (vehicle_id, space_id, session_id, event_type, occurred_at) 
       VALUES ($1, $2, $3, 'Exit', NOW()) 
       RETURNING checkin_id, total_fee, duration_minutes`,
      [vehicleId, spaceId, sessionId]
    );

    const { checkin_id, total_fee, duration_minutes } = exitRes.rows[0];

    // 2. Insert Payment Record
    // Links the money to the specific checkin session
    await client.query(
      `INSERT INTO payments (checkin_id, amount_paid, payment_method, cashier_id) 
       VALUES ($1, $2, $3, $4)`,
      [checkin_id, total_fee, paymentMethod || 'Cash', cashierId || null]
    );

    // 3. Update Parking Space Status
    await client.query(
      'UPDATE parkingspace SET status = $1 WHERE space_id = $2',
      ['Available', spaceId]
    );

    // Commit all changes
    await client.query('COMMIT');

    // Send the final official calculation back to the React Receipt
    res.json({ 
      success: true, 
      fee: parseFloat(total_fee), 
      duration: duration_minutes,
      message: "Checkout successful!"
    });

  } catch (err) {
    // If anything fails, undo all changes to prevent data corruption
    await client.query('ROLLBACK');
    console.error("Checkout Transaction Error:", err);
    res.status(500).json({ error: "Checkout failed: " + err.message });
  } finally {
    // Always release the client back to the pool
    client.release();
  }
});

export default router;