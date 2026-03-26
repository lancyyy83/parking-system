import express from "express";
import pool from "../db.js";
import { withAuditTransaction } from "./dbHelper.js";
import { authenticateToken } from "./authmiddleware.js";

const router = express.Router();

// 1. GET: Lookup parked vehicle by plate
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
      [plate ? plate.toString().toUpperCase() : null],
    );

    res.json(result.rows[0] || null);
  } catch (err) {
    console.error("Lookup Error:", err);
    res.status(500).json({ error: "Lookup failed" });
  }
});

// 2. NEW POST: Apply the actual validation (FIXES THE 404)
router.post("/", authenticateToken, async (req, res) => {
  const { 
    session_id, 
    discount_type, 
    discount_value, 
    reason, 
    validator_user_id 
  } = req.body;

  try {
    const result = await pool.query(
      `
      INSERT INTO test.parking_validation 
      (session_id, discount_type, discount_value, reason, validator_user_id, validated_at)
      VALUES ($1, $2, $3, $4, $5, NOW())
      RETURNING *;
      `,
      [session_id, discount_type, discount_value, reason, validator_user_id || 1]
    );

    res.status(201).json({
      success: true,
      message: "Validation applied successfully",
      data: result.rows[0]
    });
  } catch (err) {
    console.error("Validation Error:", err);
    res.status(500).json({ error: "Failed to save validation" });
  }
});

// 3. POST: Record a payment (Existing logic)
router.post("/payments", authenticateToken, async (req, res) => {
  await withAuditTransaction(req, res, async (client) => {
    const {
      invoice_id,
      amount_paid,
      payment_method,
      transaction_reference,
      paid_at,
    } = req.body;

    const invoiceCheck = await client.query(
      "SELECT amount_due FROM test.invoice WHERE invoice_id = $1",
      [invoice_id],
    );

    if (invoiceCheck.rows.length === 0) {
      throw new Error("Invoice not found");
    }

    const amountDue = parseFloat(invoiceCheck.rows[0].amount_due);
    const amountPaid = parseFloat(amount_paid);
    const newStatus = amountPaid >= amountDue ? "Paid" : "Partially Paid";

    const paymentResult = await client.query(
      `
      INSERT INTO test.payments 
      (invoice_id, amount_paid, payment_method, transaction_reference, paid_at)
      VALUES ($1, $2, $3, $4, $5)
      RETURNING *;
      `,
      [invoice_id, amountPaid, payment_method, transaction_reference, paid_at],
    );

    await client.query(
      "UPDATE test.invoice SET status = $1 WHERE invoice_id = $2",
      [newStatus, invoice_id],
    );

    return {
      success: true,
      message: `Payment recorded. Status updated to ${newStatus}`,
      payment_id: paymentResult.rows[0].payment_id,
      action: "CREATE_PAYMENT",
      table: "payments",
      record_id: paymentResult.rows[0].payment_id,
    };
  });
});

export default router;