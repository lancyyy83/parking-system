// backend/Routes/validation.js
import express from "express";
import pool from "../db.js";
import { withAuditTransaction } from "./dbHelper.js";
import { authenticateToken } from "./authmiddleware.js";

const router = express.Router();

/**
 * GET: Lookup an active parking session by plate number
 * Checks if the vehicle is currently parked and if it has already been validated.
 */
router.get("/parked-vehicles", async (req, res) => {
  const { plate } = req.query;

  try {
    const searchPlate = plate ? plate.toString().toUpperCase() : null;

    if (!searchPlate) {
      return res.status(400).json({ error: "Plate number is required" });
    }

    const result = await pool.query(
      `
      SELECT 
        ps.session_id,
        v.plate_number,
        ps.space_id,
        ps.entry_time,
        ps.status,
        -- Check if the session_id already exists in the validation table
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
      [searchPlate],
    );

    res.json(result.rows[0] || null);
  } catch (err) {
    console.error("Lookup Error:", err);
    res.status(500).json({ error: "Lookup failed" });
  }
});

/**
 * POST: Apply a parking validation (discount/waiver)
 * Wrapped in withAuditTransaction to handle database pooling and logging.
 */
router.post("/", authenticateToken, async (req, res) => {
  // Use the audit wrapper to handle the transaction and User ID injection
  await withAuditTransaction(req, res, async (client) => {
    const {
      session_id,
      discount_type,
      discount_value,
      reason,
      validator_user_id,
    } = req.body;

    // Fallback: If validator_user_id isn't in the body, use the ID from the JWT token
    const finalValidatorId =
      validator_user_id || req.user.id || req.user.user_id;

    // Use 'client' provided by the wrapper instead of 'pool'
    const result = await client.query(
      `
      INSERT INTO test.parking_validation 
        (session_id, validator_user_id, discount_type, discount_value, reason, applied_at)
      VALUES ($1, $2, $3, $4, $5, NOW())
      RETURNING validation_id
      `,
      [
        session_id,
        finalValidatorId,
        discount_type,
        discount_value || 0,
        reason,
      ],
    );

    // Return success response
    res.status(200).json({
      success: true,
      validation_id: result.rows[0].validation_id,
    });
  });
});

export default router;
