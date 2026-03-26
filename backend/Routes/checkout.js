import express from "express";
import pool from "../db.js";
import { authenticateToken } from "./authmiddleware.js";
import { withAuditTransaction } from "./dbHelper.js";

const router = express.Router();

/**
 * GET: All vehicles currently in the lot
 */
router.get("/parked-vehicles", authenticateToken, async (req, res) => {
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
        pv.discount_type,
        pv.discount_value,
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
      LEFT JOIN test.parking_validation pv ON s.session_id = pv.session_id
      WHERE s.exit_time IS NULL AND s.status = 'Active'
      ORDER BY s.entry_time DESC;
    `;
    const result = await pool.query(query);
    res.json(result.rows);
  } catch (err) {
    console.error("GET parked-vehicles error:", err);
    res.status(500).json({ error: "Database error fetching parked vehicles" });
  }
});

/**
 * POST: Process Checkout
 */
router.post("/process", authenticateToken, async (req, res) => {
  await withAuditTransaction(req, res, async (client) => {
    const { vehicleId, spaceId, sessionId, paymentMethod } = req.body;
    const userId = req.user?.id;

    // Log the incoming ID for debugging
    console.log(`Processing checkout for Session ID: ${sessionId}`);

    try {
      // 1. Fetch Session, Rates, AND Validation details
      // Using LEFT JOIN on parking_validation so sessions without discounts aren't filtered out
      const sessionLookup = await client.query(
        `SELECT s.entry_time, s.reservation_id, r.base_rate, r.hourly_rate, r.overnight_rate, r.grace_period_minutes,
                pv.discount_type, pv.discount_value
         FROM test.parking_session s
         JOIN test.vehicle v ON s.vehicle_id = v.vehicle_id
         LEFT JOIN test.rates r ON v.type_id = r.type_id
         LEFT JOIN test.parking_validation pv ON s.session_id = pv.session_id
         WHERE s.session_id = $1 AND s.exit_time IS NULL LIMIT 1`,
        [sessionId],
      );

      if (sessionLookup.rows.length === 0) {
        console.error(
          `Checkout failed: Session ${sessionId} not found or already closed.`,
        );
        return res
          .status(404)
          .json({ error: "Active parking session not found." });
      }

      const sessionData = sessionLookup.rows[0];
      const entryTime = new Date(sessionData.entry_time);
      const exitTime = new Date();
      const durationMinutes = Math.floor((exitTime - entryTime) / 60000);

      // 2. CALCULATE BASE + HOURLY FEE
      let subtotal = Number(sessionData.base_rate || 0);
      const hourly = Number(sessionData.hourly_rate || 0);
      const gracePeriod = Number(sessionData.grace_period_minutes || 15);

      // Simple logic: If duration exceeds grace period, bill hourly
      if (durationMinutes > gracePeriod) {
        const billableMinutes = Math.max(0, durationMinutes - 240); // Subtracting 4 hours (240 mins) base time
        const hoursToBill = Math.ceil(billableMinutes / 60);
        if (hoursToBill > 0) {
          subtotal += hoursToBill * hourly;
        }
      }

      // 3. OVERNIGHT PENALTY LOGIC
      const entryDateStr = entryTime.toDateString();
      const exitDateStr = exitTime.toDateString();
      const isOvernight =
        durationMinutes >= 1440 ||
        entryDateStr !== exitDateStr ||
        entryTime.getHours() < 2;

      if (isOvernight) {
        subtotal += Number(sessionData.overnight_rate || 0);
      }

      // --- 3.5 APPLY VALIDATION DISCOUNT ---
      let finalFee = subtotal;
      if (sessionData.discount_type) {
        const dVal = parseFloat(sessionData.discount_value || 0);
        if (sessionData.discount_type === "Full_Waiver") {
          finalFee = 0;
        } else if (sessionData.discount_type === "Flat_Rate") {
          finalFee = Math.max(0, subtotal - dVal);
        } else if (sessionData.discount_type === "Percentage") {
          const factor = dVal > 1 ? dVal / 100 : dVal;
          finalFee = Math.max(0, subtotal * (1 - factor));
        }
      }

      // 4. Update the Session
      await client.query(
        `UPDATE test.parking_session 
            SET exit_time = $1, total_fee = $2, status = 'Completed' 
            WHERE session_id = $3`,
        [exitTime, finalFee, sessionId],
      );

      // 5. Record the Payment
      await client.query(
        `INSERT INTO test.payments (session_id, amount_paid, payment_method, cashier_id) 
          VALUES ($1, $2, $3, $4)`,
        [sessionId, finalFee, paymentMethod || "Cash", userId || null],
      );

      // 6. Free the Space & Update Reservation
      const reservationId = sessionData.reservation_id;
      if (reservationId) {
        const resInfo = await client.query(
          `SELECT end_at FROM test.reservation WHERE reservation_id = $1 LIMIT 1`,
          [reservationId],
        );
        const endsAt = resInfo.rows.length
          ? new Date(resInfo.rows[0].end_at)
          : null;

        if (endsAt && endsAt > exitTime) {
          await client.query(
            "UPDATE test.parkingspace SET status = 'Reserved', current_session_id = NULL WHERE space_id = $1",
            [spaceId],
          );
          await client.query(
            "UPDATE test.reservation SET status = 'Active' WHERE reservation_id = $1",
            [reservationId],
          );
        } else {
          await client.query(
            "UPDATE test.parkingspace SET status = 'Available', current_session_id = NULL WHERE space_id = $1",
            [spaceId],
          );
          await client.query(
            "UPDATE test.reservation SET status = 'Completed' WHERE reservation_id = $1",
            [reservationId],
          );
        }
      } else {
        await client.query(
          "UPDATE test.parkingspace SET status = 'Available', current_session_id = NULL WHERE space_id = $1",
          [spaceId],
        );
      }

      res.json({ success: true, fee: finalFee, durationMinutes });
    } catch (err) {
      console.error("Transaction Error:", err);
      // withAuditTransaction usually handles the rollback, but we throw to ensure it triggers
      throw err;
    }
  });
});

export default router;
