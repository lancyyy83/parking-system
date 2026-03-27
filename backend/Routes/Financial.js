import express from "express";
import pool from "../db.js";
import { withAuditTransaction } from "./dbHelper.js";
import { authenticateToken } from "./authmiddleware.js";

const router = express.Router();

router.use(async (req, res, next) => {
  try {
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

// GET Recent Payments (Overview) - WITH SEARCH
router.get("/", async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const search = req.query.search || "";
    const offset = (page - 1) * limit;

    const params = [];
    let whereClause = "WHERE 1=1";

    if (search) {
      params.push(`%${search}%`);
      whereClause += ` AND (v.plate_number ILIKE $${params.length} OR t.name ILIKE $${params.length})`;
    }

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
      ${whereClause}
      ORDER BY p.paid_at DESC
      LIMIT $${params.length + 1} OFFSET $${params.length + 2}
    `;

    const countQuery = `
      SELECT COUNT(*) 
      FROM test.payments p
      LEFT JOIN test.parking_session ps ON p.session_id = ps.session_id
      LEFT JOIN test.vehicle v ON ps.vehicle_id = v.vehicle_id
      LEFT JOIN test.invoice i ON p.invoice_id = i.invoice_id
      LEFT JOIN test.hospital_tenant t ON i.tenant_id = t.tenant_id
      ${whereClause}
    `;

    const [dataRes, countRes] = await Promise.all([
      pool.query(dataQuery, [...params, limit, offset]),
      pool.query(countQuery, params),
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
    console.error("Fetch Error:", error);
    res.status(500).json({ success: false, error: "Failed to fetch" });
  }
});

// GET Pure Invoice Data - WITH SEARCH & EXACT STATUS FILTER
router.get("/invoices-standalone", async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const search = req.query.search || "";
    const status = req.query.status || "All";
    const offset = (page - 1) * limit;

    const params = [];
    let whereClause = "WHERE 1=1";

    if (search) {
      params.push(`%${search}%`);
      whereClause += ` AND t.name ILIKE $${params.length}`;
    }

    if (status && status !== "All") {
      params.push(status);
      whereClause += ` AND i.status = $${params.length}`;
    }

    const dataQuery = `
      SELECT 
        i.invoice_id, 
        i.invoice_number,
        i.billing_period, 
        i.status AS invoice_status, 
        t.name AS tenant_name,
        
        i.total_amount AS amount_due, 
        COALESCE((SELECT SUM(amount_paid) FROM test.payments p WHERE p.invoice_id = i.invoice_id), 0) AS amount_paid,
        i.amount_due AS remaining_balance
        
      FROM test.invoice i 
      JOIN test.hospital_tenant t ON i.tenant_id = t.tenant_id 
      ${whereClause}
      ORDER BY i.invoice_id DESC
      LIMIT $${params.length + 1} OFFSET $${params.length + 2}
    `;

    const countQuery = `
      SELECT COUNT(*) 
      FROM test.invoice i 
      JOIN test.hospital_tenant t ON i.tenant_id = t.tenant_id 
      ${whereClause}
    `;

    const [dataRes, countRes] = await Promise.all([
      pool.query(dataQuery, [...params, limit, offset]),
      pool.query(countQuery, params),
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
    res.status(500).json({ success: false, error: "Failed to fetch standalone invoices" });
  }
});

// NEW ROUTE: GET Payment History for a specific Invoice
router.get("/invoices-standalone/:id/history", authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const query = `
      SELECT payment_id, amount_paid, payment_method, transaction_reference, paid_at
      FROM test.payments
      WHERE invoice_id = $1
      ORDER BY paid_at DESC
    `;
    const result = await pool.query(query, [id]);
    res.json({ success: true, data: result.rows });
  } catch (error) {
    console.error("History Error:", error);
    res.status(500).json({ success: false, error: "Failed to fetch payment history" });
  }
});

// GET Financial Summary Stats
router.get("/summary", async (req, res) => {
  try {
    const statsQuery = `
      SELECT 
        (SELECT COALESCE(SUM(amount_paid), 0) FROM test.payments) as total_revenue,
        (SELECT COALESCE(SUM(amount_paid), 0) FROM test.payments WHERE payment_method = 'Cash') as cash_collected,
        (SELECT COUNT(*)::int FROM test.invoice WHERE status = 'Unpaid' OR status = 'Overdue' OR status = 'Partially Paid') as pending_count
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

// GET Tenant Invoices (Legacy route)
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

// GET Tenants for Dropdown (Only Inactive contracts)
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

// POST Create New Invoice and flip status to Active
router.post("/", authenticateToken, async (req, res) => {
  await withAuditTransaction(req, res, async (client) => {
    const { tenant_id, billing_period, total } = req.body;

    if (!tenant_id || !total) {
      throw new Error("Missing required fields");
    }

    const finalBillingPeriod = billing_period
      ? new Date(billing_period)
      : new Date();

    // Insert Invoice with total_amount
    const invoiceQuery = `
      INSERT INTO test.invoice (tenant_id, billing_period, amount_due, total_amount, status) 
      VALUES ($1, $2, $3, $3, $4) 
      RETURNING invoice_id
    `;
    const result = await client.query(invoiceQuery, [
      tenant_id,
      finalBillingPeriod,
      Number(total),
      "Unpaid",
    ]);

    // Update contract status to Active
    await client.query(
      "UPDATE test.tenant_contract SET status = 'Active' WHERE tenant_id = $1",
      [tenant_id],
    );

    res.status(201).json({
      success: true,
      invoice_id: result.rows[0].invoice_id,
    });
  });
});

// POST New Payment
router.post("/payments", authenticateToken, async (req, res) => {
  await withAuditTransaction(req, res, async (client) => {
    let {
      invoice_id,
      amount_paid,
      payment_method,
      transaction_reference,
      paid_at,
    } = req.body;

    const finalPaidAt = paid_at ? new Date(paid_at) : new Date();

    const invoiceCheck = await client.query(
      "SELECT amount_due FROM test.invoice WHERE invoice_id = $1",
      [invoice_id],
    );

    if (invoiceCheck.rows.length === 0) {
      throw new Error("Invoice not found");
    }

    const currentAmountDue = parseFloat(invoiceCheck.rows[0].amount_due);
    const thisPayment = parseFloat(amount_paid);

    if (thisPayment > currentAmountDue) {
      throw new Error(
        `Payment exceeds remaining balance. Remaining: ₱${currentAmountDue.toFixed(2)}`
      );
    }

    const newAmountDue = currentAmountDue - thisPayment;
    const newStatus = newAmountDue <= 0 ? "Paid" : "Partially Paid";

    const paymentQuery = `
        INSERT INTO test.payments (invoice_id, amount_paid, payment_method, transaction_reference, paid_at)
        VALUES ($1, $2, $3, $4, $5) RETURNING *;
      `;
    const paymentResult = await client.query(paymentQuery, [
      invoice_id,
      thisPayment,
      payment_method,
      transaction_reference,
      finalPaidAt,
    ]);

    await client.query(
      `UPDATE test.invoice 
       SET amount_due = $1, 
           status = $2 
       WHERE invoice_id = $3`,
      [Math.max(0, newAmountDue), newStatus, invoice_id],
    );

    res.status(201).json({
      success: true,
      message: `Payment recorded. Status updated to ${newStatus}`,
      payment_id: paymentResult.rows[0].payment_id,
    });
  });
});

export default router;