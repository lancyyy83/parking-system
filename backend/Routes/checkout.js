import express from 'express';
import pool from '../db.js';
import { authenticateToken } from "./authmiddleware.js";

const router = express.Router();

/**
 * GET: All vehicles currently in the lot
 */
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
        r.hourly_rate AS "hourlyRate",
        r.overnight_rate AS "overnightRate",
        
        -- Overextended (> 4 hours)
        (EXTRACT(EPOCH FROM (NOW() - ce.occurred_at))/3600 > 4) AS "isOverextended",
        
        -- NEW: Overnight Rule (12:00 AM to 2:00 AM)
        -- True if the vehicle crossed midnight OR entered today before 2:00 AM
        (
            ce.occurred_at::date < NOW()::date 
            OR 
            EXTRACT(HOUR FROM ce.occurred_at) < 2
        ) AS "isOvernight"
        
      FROM checkinevent ce
      JOIN vehicle v ON ce.vehicle_id = v.vehicle_id
      JOIN parkingspace ps ON ce.space_id = ps.space_id 
      JOIN vehicle_types vt ON v.vehicle_type = vt.type_name
      JOIN rates r ON vt.type_id = r.type_id
      WHERE ce.event_type = 'Entry' 
      AND ps.status IN ('Occupied', 'Reserved')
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
 */
router.post('/process', authenticateToken, async (req, res) => {
  const { vehicleId, spaceId, sessionId, paymentMethod } = req.body;
  const userId = req.user?.user_id || req.user?.id;
  const client = await pool.connect();

  try {
    await client.query('BEGIN');
    
    if (userId) {
        await client.query(`SET LOCAL myapp.current_user_id = '${userId}'`);
    }

    // 1. Fetch the Entry Time so we can calculate the overnight window
    const entryLookup = await client.query(
      `SELECT occurred_at, reservation_id FROM public.checkinevent 
       WHERE session_id = $1 AND event_type = 'Entry' LIMIT 1`,
      [sessionId]
    );
    
    if (entryLookup.rows.length === 0) {
        throw new Error("Entry record not found for this session.");
    }

    const entryTime = new Date(entryLookup.rows[0].occurred_at);
    const exitTime = new Date(); 

    // 2. Insert the Exit Event
    const exitRes = await client.query(
      `INSERT INTO checkinevent (vehicle_id, space_id, session_id, event_type, occurred_at) 
       VALUES ($1, $2, $3, 'Exit', $4) 
       RETURNING checkin_id, total_fee, duration_minutes`,
      [vehicleId, spaceId, sessionId, exitTime]
    );

    let { checkin_id, total_fee, duration_minutes } = exitRes.rows[0];
    let finalFee = Number(total_fee);

    // 3. OVERNIGHT PENALTY LOGIC (12:00 AM - 2:00 AM)
    const entryDateStr = entryTime.toDateString();
    const exitDateStr = exitTime.toDateString();
    
    // Rule: Crossed midnight OR entered before 2 AM today OR parked for >= 24h
    const isOvernight = (duration_minutes >= 1440) || 
                        (entryDateStr !== exitDateStr) || 
                        (entryTime.getHours() < 2);

    if (isOvernight) {
        // Fetch the specific overnight rate for this vehicle type
        const rateLookup = await client.query(`
            SELECT r.overnight_rate 
            FROM vehicle v
            JOIN vehicle_types vt ON v.vehicle_type = vt.type_name
            JOIN rates r ON vt.type_id = r.type_id
            WHERE v.vehicle_id = $1
        `, [vehicleId]);

        const overnightPenalty = Number(rateLookup.rows[0]?.overnight_rate) || 0;
        finalFee += overnightPenalty;

        // Update the exit event with the new final fee
        await client.query(
            `UPDATE checkinevent SET total_fee = $1 WHERE checkin_id = $2`, 
            [finalFee, checkin_id]
        );
    }

    // 4. Record the Payment
    await client.query(
      `INSERT INTO payments (checkin_id, amount_paid, payment_method, cashier_id) VALUES ($1, $2, $3, $4)`,
      [checkin_id, finalFee, paymentMethod || 'Cash', userId || null]
    );

   // 5. Free the Space & Update Reservation
    const reservationId = entryLookup.rows[0].reservation_id;
    
    if (reservationId) {
      const resInfo = await client.query(`SELECT end_at FROM public.reservation WHERE reservation_id = $1 LIMIT 1`, [reservationId]);
      const endsAt = resInfo.rows.length ? new Date(resInfo.rows[0].end_at) : null;

      // If there is still a reservation time left, set to Reserved
      if (endsAt && endsAt > exitTime) {
        await client.query('UPDATE parkingspace SET status = $1 WHERE space_id = $2', ['Reserved', spaceId]);
        await client.query(`UPDATE public.reservation SET status = 'Active' WHERE reservation_id = $1`, [reservationId]);
      } else {
        // Reservation is finished
        await client.query('UPDATE parkingspace SET status = $1 WHERE space_id = $2', ['Available', spaceId]);
        await client.query(`UPDATE public.reservation SET status = 'Completed' WHERE reservation_id = $1`, [reservationId]);
      }
    } else {
      // MANUAL CHECK-IN: Always set to Available
      await client.query('UPDATE parkingspace SET status = $1 WHERE space_id = $2', ['Available', spaceId]);
      
      // OPTIONAL: If you want to keep the session visible in the history for a bit,
      // you could add a 'PendingExit' status here, but 'Available' is standard.
    }
    
    await client.query('COMMIT');
    res.json({ success: true, fee: finalFee });
    
  } catch (err) {
    await client.query('ROLLBACK');
    res.status(500).json({ error: err.message });
  } finally {
    client.release();
  }
});

export default router;