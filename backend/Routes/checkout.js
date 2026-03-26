import express from 'express';
import pool from '../db.js';
import { authenticateToken } from "./authmiddleware.js";
import { withAuditTransaction } from './dbHelper.js';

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
        vt.type_name AS "vehicleType",
        ps.space_id AS "spaceId",
        ps.space_code AS slot,
        s.session_id AS "sessionId",
        s.entry_time AS "entryTime",
        s.reservation_id,
        r.base_rate AS "baseRate",
        r.hourly_rate AS "hourlyRate",
        r.overnight_rate AS "overnightRate",
        
        -- Overextended (> 4 hours)
        (EXTRACT(EPOCH FROM (NOW() - s.entry_time))/3600 > 4) AS "isOverextended",
        
        -- Overnight Rule (12:00 AM to 2:00 AM)
        (
            s.entry_time::date < NOW()::date 
            OR 
            EXTRACT(HOUR FROM s.entry_time) < 2
        ) AS "isOvernight"
        
      FROM test.parking_session s
      JOIN test.vehicle v ON s.vehicle_id = v.vehicle_id
      JOIN test.parkingspace ps ON s.space_id = ps.space_id 
      JOIN test.vehicle_types vt ON v.type_id = vt.type_id
      LEFT JOIN test.rates r ON vt.type_id = r.type_id
      WHERE s.exit_time IS NULL AND s.status = 'Active'
      ORDER BY s.entry_time DESC;
    `;
    const result = await pool.query(query);
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Database error fetching parked vehicles" });
  }
});

/**
 * POST: Process Checkout
 */
router.post('/process', authenticateToken, async (req, res) => {
  await withAuditTransaction(req, res, async (client) => {
      const { vehicleId, spaceId, sessionId, paymentMethod } = req.body;
      const userId = req.user?.id; 

      try {
        await client.query('BEGIN');
        
        // 1. Fetch the Session details and Rates
        const sessionLookup = await client.query(
          `SELECT s.entry_time, s.reservation_id, r.base_rate, r.hourly_rate, r.overnight_rate, r.grace_period_minutes
          FROM test.parking_session s
          JOIN test.vehicle v ON s.vehicle_id = v.vehicle_id
          LEFT JOIN test.rates r ON v.type_id = r.type_id
          WHERE s.session_id = $1 AND s.exit_time IS NULL LIMIT 1`,
          [sessionId]
        );
        
        if (sessionLookup.rows.length === 0) {
            throw new Error("Active parking session not found.");
        }

        const sessionData = sessionLookup.rows[0];
        const entryTime = new Date(sessionData.entry_time);
        const exitTime = new Date(); 
        const durationMinutes = Math.floor((exitTime - entryTime) / 60000);

        // 2. CALCULATE FEE
        let finalFee = Number(sessionData.base_rate || 0);
        const hourly = Number(sessionData.hourly_rate || 0);
        const gracePeriod = Number(sessionData.grace_period_minutes || 15);

        if (durationMinutes > gracePeriod) {
            const billableMinutes = Math.max(0, durationMinutes - 60); 
            const hoursToBill = Math.ceil(billableMinutes / 60);
            finalFee += (hoursToBill * hourly);
        }

        // 3. OVERNIGHT PENALTY LOGIC
        const entryDateStr = entryTime.toDateString();
        const exitDateStr = exitTime.toDateString();
        
        const isOvernight = (durationMinutes >= 1440) || 
                            (entryDateStr !== exitDateStr) || 
                            (entryTime.getHours() < 2);

        if (isOvernight) {
            const overnightPenalty = Number(sessionData.overnight_rate || 0);
            finalFee += overnightPenalty;
        }

        // 4. Update the Session
        await client.query(
            `UPDATE test.parking_session 
            SET exit_time = $1, total_fee = $2, status = 'Completed' 
            WHERE session_id = $3`, 
            [exitTime, finalFee, sessionId]
        );

        // 5. Record the Payment
        await client.query(
          `INSERT INTO test.payments (session_id, amount_paid, payment_method, cashier_id) 
          VALUES ($1, $2, $3, $4)`,
          [sessionId, finalFee, paymentMethod || 'Cash', userId || null]
        );

      // 6. Free the Space & Update Reservation
        const reservationId = sessionData.reservation_id;
        
        if (reservationId) {
          const resInfo = await client.query(`SELECT end_at FROM test.reservation WHERE reservation_id = $1 LIMIT 1`, [reservationId]);
          const endsAt = resInfo.rows.length ? new Date(resInfo.rows[0].end_at) : null;

          if (endsAt && endsAt > exitTime) {
            await client.query('UPDATE test.parkingspace SET status = $1, current_session_id = NULL WHERE space_id = $2', ['Reserved', spaceId]);
            await client.query(`UPDATE test.reservation SET status = 'Active' WHERE reservation_id = $1`, [reservationId]);
          } else {
            await client.query('UPDATE test.parkingspace SET status = $1, current_session_id = NULL WHERE space_id = $2', ['Available', spaceId]);
            await client.query(`UPDATE test.reservation SET status = 'Completed' WHERE reservation_id = $1`, [reservationId]);
          }
        } else {
          await client.query('UPDATE test.parkingspace SET status = $1, current_session_id = NULL WHERE space_id = $2', ['Available', spaceId]);
        }
        
        await client.query('COMMIT');
        res.json({ success: true, fee: finalFee, durationMinutes });
        
      } catch (err) {
        await client.query('ROLLBACK');
        res.status(500).json({ error: err.message });
      } finally {
        client.release();
      }
  });
});

export default router;