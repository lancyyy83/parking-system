import express from "express";
import pool from "../db.js";
import { withAuditTransaction } from "./dbHelper.js";
import { authenticateToken } from "./authmiddleware.js";

const router = express.Router();

router.use(async (req, res, next) => {
  try {
    await pool.query("SET search_path TO test, public");
    await pool.query("SET search_path TO test, public");
    next();
  } catch (err) {
    next(err);
  }
});

// Health check
router.get("/health", (req, res) => {
  res.json({ status: "ok", message: "API is running" });
});

// GET Recent Payments (Overview)
router.get("/", async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const offset = (page - 1) * limit;

    // Query for data
    const dataQuery = `
      SELECT 
        p.amount_paid, p.payment_method, p.paid_at,
        p.session_id, p.invoice_id, v.plate_number, 
        t.name as tenant_name
      FROM test.payments p
      LEFT JOIN test.parking_session ps ON p.session_id = ps.session_id
      LEFT JOIN test.vehicle v ON ps.vehicle_id = v.vehicle_id
      LEFT JOIN test.invoice i ON p.invoice_id = i.invoice_id
      LEFT JOIN test.hospital_tenant t ON i.tenant_id = t.tenant_id
      ORDER BY p.paid_at DESC
      LIMIT $1 OFFSET $2
    `;

    // Query for total count
    const countQuery = `SELECT COUNT(*) FROM test.payments`;

    const [dataRes, countRes] = await Promise.all([
      pool.query(dataQuery, [limit, offset]),
      pool.query(countQuery),
    ]);

    const totalItems = parseInt(countRes.rows[0].count);

    res.json({
      success: true,
      data: dataRes.rows,
      pagination: {
        totalItems,
        totalPages: Math.ceil(totalItems / limit),
        currentPage: page,
      },
    });
  } catch (error) {
    console.error("Fetch Error:", error);
    res.status(500).json({ success: false, error: "Failed to fetch" });
  }
});
// GET Pure Invoice Data (One row per invoice)
router.get("/invoices-standalone", async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const offset = (page - 1) * limit;

    const dataQuery = `
      SELECT 
        i.invoice_id, 
        i.invoice_number,
        i.billing_period, 
        i.amount_due AS remaining_balance, 
        i.status AS invoice_status, 
        t.name AS tenant_name,
        -- Calculate total paid by summing linked payments
        COALESCE(SUM(p.amount_paid), 0) AS total_deposited
      FROM test.invoice i 
      JOIN test.hospital_tenant t ON i.tenant_id = t.tenant_id 
      LEFT JOIN test.payments p ON i.invoice_id = p.invoice_id 
      GROUP BY i.invoice_id, t.tenant_id, t.name
      ORDER BY i.invoice_id DESC
      LIMIT $1 OFFSET $2
    `;

    const countQuery = `SELECT COUNT(*) FROM test.invoice`;

    const [dataRes, countRes] = await Promise.all([
      pool.query(dataQuery, [limit, offset]),
      pool.query(countQuery),
    ]);

    res.json({
      success: true,
      data: dataRes.rows,
      pagination: {
        totalItems: parseInt(countRes.rows[0].count),
        totalPages: Math.ceil(parseInt(countRes.rows[0].count) / limit),
        currentPage: page,
      },
    });
  } catch (error) {
    console.error("Invoice Route Error:", error);
    res
      .status(500)
      .json({ success: false, error: "Failed to fetch standalone invoices" });
  }
});

// GET Financial Summary Stats
// GET /api/financial/summary
router.get("/summary", async (req, res) => {
  try {
    const statsQuery = `
      SELECT 
        (SELECT COALESCE(SUM(amount_paid), 0) FROM test.payments) as total_revenue,
        (SELECT COALESCE(SUM(amount_paid), 0) FROM test.payments WHERE payment_method = 'Cash') as cash_collected,
        (SELECT COUNT(*)::int FROM test.invoice WHERE status = 'Unpaid') as pending_count
      `;

    const result = await pool.query(statsQuery);
    const row = result.rows[0];

    res.json({
      totalRevenue: parseFloat(row.total_revenue),
      cashCollected: parseFloat(row.cash_collected),
      digitalPayments:
        parseFloat(row.total_revenue) - parseFloat(row.cash_collected),
      pendingInvoices: row.pending_count,
    });
  } catch (error) {
    console.error("Stats Error:", error);
    res.status(500).json({ error: "Failed to fetch summary" });
  }
});

// GET Tenant Invoices
router.get("/tenants", async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const offset = (page - 1) * limit;

    const dataQuery = `
      SELECT 
        i.invoice_id, i.billing_period, i.amount_due, 
        i.status AS invoice_status, t.name AS tenant_name, 
        p.payment_method, p.paid_at 
      FROM test.invoice i 
      JOIN test.hospital_tenant t ON i.tenant_id = t.tenant_id 
      LEFT JOIN test.payments p ON i.invoice_id = p.invoice_id 
      ORDER BY i.invoice_id DESC
      LIMIT $1 OFFSET $2
    `;

    const countQuery = `SELECT COUNT(*) FROM test.invoice`;

    const [dataRes, countRes] = await Promise.all([
      pool.query(dataQuery, [limit, offset]),
      pool.query(countQuery),
    ]);

    const totalItems = parseInt(countRes.rows[0].count);

    res.json({
      success: true,
      data: dataRes.rows,
      pagination: {
        totalItems,
        totalPages: Math.ceil(totalItems / limit),
        currentPage: page,
      },
    });
  } catch (error) {
    console.error("Database Error:", error);
    res.status(500).json({ success: false, error: "Failed to fetch reports" });
  }
});

// UPDATED: GET Tenants for Dropdown (Only Inactive contracts)
router.get("/tenants-list", async (req, res) => {
  try {
    const query = `
      SELECT 
        t.tenant_id, 
        t.name AS tenant_name, 
        c.monthly_rate 
      FROM test.hospital_tenant t
      INNER JOIN test.tenant_contract c ON t.tenant_id = c.tenant_id
      WHERE c.status = 'Inactive' 
      ORDER BY t.name ASC
    `;
    const result = await pool.query(query);
    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ error: "Failed to load tenants" });
  }
});

// UPDATED: POST Create New Invoice and flip status to Active
router.post("/", authenticateToken, async (req, res) => {
  await withAuditTransaction(req, res, async (client) => {
    const { tenant_id, billing_period, total } = req.body;

    if (!tenant_id || !total) {
      // Wrapper will catch this, rollback, and send a 500/400 response
      throw new Error("Missing required fields");
    }

    const finalBillingPeriod = billing_period
      ? new Date(billing_period)
      : new Date();

    // 1. Insert Invoice
    const invoiceQuery = `
      INSERT INTO test.invoice (tenant_id, billing_period, amount_due, status) 
      VALUES ($1, $2, $3, $4) 
      RETURNING invoice_id
    `;
    const result = await client.query(invoiceQuery, [
      tenant_id,
      finalBillingPeriod,
      Number(total),
      "Unpaid",
    ]);

    // 2. Update contract status to Active
    await client.query(
      "UPDATE test.tenant_contract SET status = 'Active' WHERE tenant_id = $1",
      [tenant_id],
    );

    // 3. Send success response (Wrapper automatically commits)
    res.status(201).json({
      success: true,
      invoice_id: result.rows[0].invoice_id,
    });
  });
});

router.post("/payments", authenticateToken, async (req, res) => {
  await withAuditTransaction(req, res, async (client) => {
    let {
      invoice_id,
      amount_paid,
      payment_method,
      transaction_reference,
      paid_at,
    } = req.body;

    // --- THE PROPER TIMEZONE FIX ---
    // If paid_at is missing, just use new Date().
    // The 'pg' library automatically converts Node Date objects into standard
    // UTC formats that PostgreSQL understands perfectly.
    const finalPaidAt = paid_at ? new Date(paid_at) : new Date();
    // -------------------------------

    // 1. Get the current amount_due
    const invoiceCheck = await client.query(
      "SELECT amount_due FROM test.invoice WHERE invoice_id = $1",
      [invoice_id],
    );

    if (invoiceCheck.rows.length === 0) {
      throw new Error("Invoice not found");
    }

    const currentAmountDue = parseFloat(invoiceCheck.rows[0].amount_due);
    const thisPayment = parseFloat(amount_paid);

    // Prevent negative amount_due and overpayment (Fixed missing backticks)
    if (thisPayment > currentAmountDue) {
      throw new Error(
        "Payment exceeds remaining balance. Remaining: ₱${currentAmountDue.toFixed(2)}",
      );
    }

    const newAmountDue = currentAmountDue - thisPayment;

    // 2. Determine new status
    const newStatus = newAmountDue <= 0 ? "Paid" : "Partially Paid";

    // 3. Insert the payment record
    const paymentQuery = `
        INSERT INTO test.payments (invoice_id, amount_paid, payment_method, transaction_reference, paid_at)
        VALUES ($1, $2, $3, $4, $5) RETURNING *;
      `;
    const paymentResult = await client.query(paymentQuery, [
      invoice_id,
      thisPayment,
      payment_method,
      transaction_reference,
      finalPaidAt, // Passed standard date object
    ]);

    // 4. Update: subtract from amount_due and update status
    await client.query(
      `UPDATE test.invoice 
       SET amount_due = $1, 
           status = $2 
       WHERE invoice_id = $3`,
      [Math.max(0, newAmountDue), newStatus, invoice_id],
    );

    // 5. Send success response (Fixed missing backticks)
    res.status(201).json({
      success: true,
      message: "Payment recorded. Status updated to ${newStatus}",
      payment_id: paymentResult.rows[0].payment_id,
    });
  });
});

export default router;
