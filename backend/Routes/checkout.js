import express from 'express';
import pool from '../db.js';

// 1. 👇 IMPORT THE MIDDLEWARE
import { authenticateToken } from "./authmiddleware.js";

const router = express.Router();

/**
 * GET: All vehicles currently in the lot
 * Optimized to fetch only what the UI needs for the list and live calculation.
 */
// 2. 👇 ADD MIDDLEWARE HERE
router.get('/parked-vehicles', authenticateToken, async (req, res) => {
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
// 3. 👇 ADD MIDDLEWARE HERE
router.post('/process', authenticateToken, async (req, res) => {
  const { vehicleId, spaceId, sessionId, paymentMethod } = req.body;
  
  // 👇 Grab the ID safely from the token
  const userId = req.user?.user_id || req.user?.id;
  
  const client = await pool.connect();

  try {
    await client.query('BEGIN');
    
    // 4. 👇 WHISPER THE ID TO POSTGRESQL FOR THE AUDIT LOG
    if (userId) {
        await client.query(`SET LOCAL myapp.current_user_id = '${userId}'`);
    }

    // 1. Insert Exit Event (Trigger calculates total_fee here)
    const exitRes = await client.query(
      `INSERT INTO checkinevent (vehicle_id, space_id, session_id, event_type, occurred_at) 
       VALUES ($1, $2, $3, 'Exit', NOW()) 
       RETURNING checkin_id, total_fee, duration_minutes`,
      [vehicleId, spaceId, sessionId]
    );

    const { checkin_id, total_fee } = exitRes.rows[0];

    // 2. Record Payment (👇 BONUS FIX: We are now saving the cashier_id!)
    await client.query(
      `INSERT INTO payments (checkin_id, amount_paid, payment_method, cashier_id) VALUES ($1, $2, $3, $4)`,
      [checkin_id, total_fee, paymentMethod || 'Cash', userId || null]
    );

    // 3. Free the Space -- but if the space was part of a reservation that still has time remaining,
    // keep it "Reserved" instead of making it Available and also restore the reservation status.
    // We look up the original entry event by session_id to know which reservation (if any) was used.
    const entryLookup = await client.query(
      `SELECT reservation_id FROM public.checkinevent
       WHERE session_id = $1 AND event_type = 'Entry' LIMIT 1`,
      [sessionId]
    );

    const reservationId = entryLookup.rows[0]?.reservation_id;
    if (reservationId) {
      // fetch the reservation end time so we can compare with now
      const resInfo = await client.query(
        `SELECT end_at FROM public.reservation WHERE reservation_id = $1 LIMIT 1`,
        [reservationId]
      );

      const now = new Date();
      const endsAt = resInfo.rows.length ? new Date(resInfo.rows[0].end_at) : null;

      if (endsAt && endsAt > now) {
        // reservation is still in its window – keep slot reserved and reset status
        await client.query('UPDATE parkingspace SET status = $1 WHERE space_id = $2', ['Reserved', spaceId]);
        await client.query(
          `UPDATE public.reservation SET status = 'Active' WHERE reservation_id = $1`,
          [reservationId]
        );
      } else {
        // reservation has expired (or we couldn't fetch it) – mark space available
        await client.query('UPDATE parkingspace SET status = $1 WHERE space_id = $2', ['Available', spaceId]);
        // mark the reservation complete so it won't be considered active again
        if (reservationId) {
          await client.query(
            `UPDATE public.reservation SET status = 'Completed' WHERE reservation_id = $1`,
            [reservationId]
          );
        }
      }
    } else {
      // not tied to a reservation – just free the space
      await client.query('UPDATE parkingspace SET status = $1 WHERE space_id = $2', ['Available', spaceId]);
    }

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