import express from "express";
import pool from "../db.js";
import { withAuditTransaction } from "./dbHelper.js";

const router = express.Router();

router.get("/parked-vehicles", async (req, res) => {
  const { plate } = req.query;
  try {
    const result = await pool.query(
      `
      SELECT 
        ps.session_id,
        v.plate_number,
        ps.space_id,
        ps.entry_time,
        ps.total_fee,
        ps.status,
        -- This subquery checks if the session_id already exists in the validation table
        EXISTS (
          SELECT 1 FROM test.parking_validation pv 
          WHERE pv.session_id = ps.session_id
        ) as is_validated
      FROM test.parking_session ps
      JOIN test.vehicle v ON ps.vehicle_id = v.vehicle_id
      WHERE v.plate_number = $1
        AND ps.exit_time IS NULL
      LIMIT 1
    `,
      [plate?.toString().toUpperCase()],
    );

    res.json(result.rows[0] || null);
  } catch (err) {
    console.error("Lookup Error:", err);
    res.status(500).json({ error: "Lookup failed" });
  }
});

// POST: Record a new validation entry
router.post("/", authenticateToken, async (req, res) => {
  // Use the 'client' provided by the wrapper for ALL queries inside
  await withAuditTransaction(req, res, async (client) => {
    const {
      session_id,
      discount_type,
      discount_value,
      reason,
      validator_user_id,
    } = req.body;

    // Use client.query instead of pool.query
    const result = await client.query(
      `
      INSERT INTO test.parking_validation 
        (session_id, validator_user_id, discount_type, discount_value, reason, applied_at)
      VALUES ($1, $2, $3, $4, $5, NOW())
      RETURNING validation_id
      `,
      [
        session_id,
        validator_user_id,
        discount_type,
        discount_value || 0,
        reason,
      ],
    );

    // Return the response data so the wrapper can handle the final res.status
    return {
      success: true,
      validation_id: result.rows[0].validation_id,
    };
  });
});
export default router;
