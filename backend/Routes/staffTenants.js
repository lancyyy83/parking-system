import express from "express";
import pool from "../db.js";

const router = express.Router();

// ==========================================
// STAFF ROUTES (Internal_Department)
// ==========================================

router.get("/staff", async (req, res) => {
  try {
    const { search } = req.query;
    let query = `
            SELECT tenant_id, name, tenant_type, billing_email, status
            FROM hospital_tenant
            WHERE tenant_type = 'Internal_Department'
        `;
    const params = [];

    if (search && search.trim()) {
      query += ` AND (name ILIKE $1 OR billing_email ILIKE $1)`;
      params.push(`%${search}%`);
    }

    query += ` ORDER BY name ASC`;
    const result = await pool.query(query, params);

    const staff = result.rows.map((row) => ({
      staff_id: row.tenant_id,
      name: row.name,
      email: row.billing_email,
      tenant_type: row.tenant_type,
      status: row.status,
      position: "Staff",
      department: "Internal",
      plate_number: null,
      verification_status: row.status === "Active" ? "Verified" : "Pending",
    }));

    res.json({ success: true, data: staff });
  } catch (error) {
    console.error("Error fetching staff:", error);
    res
      .status(500)
      .json({
        success: false,
        message: "Error fetching staff",
        error: error.message,
      });
  }
});

// ==========================================
// TENANTS ROUTES (External_Clinic)
// ==========================================

router.get("/tenants", async (req, res) => {
  try {
    const { search } = req.query;
    let query = `
            SELECT tenant_id, name, tenant_type, billing_email, status
            FROM hospital_tenant
            WHERE tenant_type = 'External_Clinic'
        `;
    const params = [];

    if (search && search.trim()) {
      query += ` AND (name ILIKE $1 OR billing_email ILIKE $1)`;
      params.push(`%${search}%`);
    }

    query += ` ORDER BY name ASC`;
    const result = await pool.query(query, params);

    const tenantsWithContracts = await Promise.all(
      result.rows.map(async (tenant) => {
        const contractCount = await pool.query(
          "SELECT COUNT(*) FROM tenant_contract WHERE tenant_id = $1 AND status = $2",
          [tenant.tenant_id, "Active"],
        );
        return {
          ...tenant,
          contract_count: parseInt(contractCount.rows[0].count),
          staff_count: 0,
        };
      }),
    );

    res.json({ success: true, data: tenantsWithContracts });
  } catch (error) {
    console.error("Error fetching tenants:", error);
    res.status(500).json({ success: false, message: "Error fetching tenants" });
  }
});

// ==========================================
// CONTRACTS ROUTES
// ==========================================

router.get("/contracts", async (req, res) => {
  try {
    const { search } = req.query;
    let query = `
            SELECT
                c.contract_id, c.tenant_id, c.start_date, c.end_date,
                c.monthly_rate, c.max_slots, c.status,
                t.name as tenant_name, t.tenant_type,
                (c.end_date::date - CURRENT_DATE::date) as days_remaining
            FROM tenant_contract c
            LEFT JOIN hospital_tenant t ON c.tenant_id = t.tenant_id
            WHERE t.tenant_type = 'External_Clinic'
        `;
    const params = [];

    if (search && search.trim()) {
      query += ` AND t.name ILIKE $1`;
      params.push(`%${search}%`);
    }

    query += ` ORDER BY c.end_date ASC`;
    const result = await pool.query(query, params);

    const updatedContracts = result.rows.map((contract) => {
      let computedStatus = contract.status;
      if (contract.status === "Active") {
        if (contract.days_remaining < 0) computedStatus = "Expired";
        else if (contract.days_remaining <= 30) computedStatus = "Expiring";
      }
      return { ...contract, computed_status: computedStatus };
    });

    res.json({ success: true, data: updatedContracts });
  } catch (error) {
    console.error("Error fetching contracts:", error);
    res
      .status(500)
      .json({ success: false, message: "Error fetching contracts" });
  }
});

router.post("/contracts", async (req, res) => {
  try {
    const {
      tenant_id,
      start_date,
      end_date,
      monthly_rate,
      max_slots,
      status = "Inactive",
    } = req.body;

    if (!tenant_id || !start_date || !end_date || !monthly_rate || !max_slots) {
      return res
        .status(400)
        .json({ success: false, message: "Missing required fields" });
    }

    const tenantCheck = await pool.query(
      "SELECT tenant_type, status FROM hospital_tenant WHERE tenant_id = $1",
      [tenant_id],
    );

    if (tenantCheck.rows.length === 0)
      return res
        .status(400)
        .json({ success: false, message: "Tenant not found" });
    if (tenantCheck.rows[0].tenant_type !== "External_Clinic")
      return res
        .status(400)
        .json({
          success: false,
          message: "Only External Clinics can have contracts",
        });

    const start = new Date(start_date);
    const end = new Date(end_date);
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    if (end <= start)
      return res
        .status(400)
        .json({ success: false, message: "End date must be after start date" });

    // Check for overlaps
    const overlapping = await pool.query(
      `
            SELECT contract_id FROM tenant_contract 
            WHERE tenant_id = $1 AND status = 'Active'
            AND (
                (start_date <= $2 AND end_date >= $2) OR
                (start_date <= $3 AND end_date >= $3) OR
                (start_date >= $2 AND end_date <= $3)
            )
        `,
      [tenant_id, start_date, end_date],
    );

    if (overlapping.rows.length > 0) {
      return res
        .status(400)
        .json({
          success: false,
          message: "Contract overlaps with an existing active contract",
        });
    }

    let finalStatus = status;
    if (status === "Active") {
      if (start <= today && end >= today) finalStatus = "Active";
      else if (start > today) finalStatus = "Pending";
      else finalStatus = "Expired";
    }

    const result = await pool.query(
      `
            INSERT INTO tenant_contract (tenant_id, start_date, end_date, monthly_rate, max_slots, status)
            VALUES ($1, $2, $3, $4, $5, $6) RETURNING *
        `,
      [tenant_id, start_date, end_date, monthly_rate, max_slots, finalStatus],
    );

    res
      .status(201)
      .json({
        success: true,
        message: "Contract created successfully",
        data: result.rows[0],
      });
  } catch (error) {
    console.error("Error creating contract:", error);
    res
      .status(500)
      .json({
        success: false,
        message: "Error creating contract",
        error: error.message,
      });
  }
});

router.put("/contracts/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const { start_date, end_date, monthly_rate, max_slots, status } = req.body;

    const exists = await pool.query(
      "SELECT tenant_id FROM tenant_contract WHERE contract_id = $1",
      [id],
    );
    if (exists.rows.length === 0)
      return res
        .status(404)
        .json({ success: false, message: "Contract not found" });

    const result = await pool.query(
      `
            UPDATE tenant_contract
            SET 
                start_date = COALESCE($1, start_date),
                end_date = COALESCE($2, end_date),
                monthly_rate = COALESCE($3, monthly_rate),
                max_slots = COALESCE($4, max_slots),
                status = COALESCE($5, status)
            WHERE contract_id = $6 RETURNING *
        `,
      [start_date, end_date, monthly_rate, max_slots, status, id],
    );

    res.json({
      success: true,
      message: "Contract updated successfully",
      data: result.rows[0],
    });
  } catch (error) {
    res
      .status(500)
      .json({ success: false, message: "Error updating contract" });
  }
});

router.delete("/contracts/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const result = await pool.query(
      "DELETE FROM tenant_contract WHERE contract_id = $1 RETURNING contract_id",
      [id],
    );
    if (result.rows.length === 0)
      return res
        .status(404)
        .json({ success: false, message: "Contract not found" });
    res.json({ success: true, message: "Contract deleted successfully" });
  } catch (error) {
    res
      .status(500)
      .json({ success: false, message: "Error deleting contract" });
  }
});

// ==========================================
// TENANT MANAGEMENT
// ==========================================

router.post("/", async (req, res) => {
  try {
    const { name, tenant_type, billing_email, status = "Active" } = req.body;
    if (!name || !tenant_type)
      return res
        .status(400)
        .json({ success: false, message: "Name and type required" });

    const result = await pool.query(
      `
            INSERT INTO hospital_tenant (name, tenant_type, billing_email, status)
            VALUES ($1, $2, $3, $4) RETURNING *
        `,
      [name, tenant_type, billing_email, status],
    );

    res.status(201).json({ success: true, data: result.rows[0] });
  } catch (error) {
    res.status(500).json({ success: false, message: "Error creating tenant" });
  }
});

router.put("/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const { name, tenant_type, billing_email, status } = req.body;
    const result = await pool.query(
      `
            UPDATE hospital_tenant
            SET name = COALESCE($1, name), tenant_type = COALESCE($2, tenant_type),
                billing_email = COALESCE($3, billing_email), status = COALESCE($4, status)
            WHERE tenant_id = $5 RETURNING *
        `,
      [name, tenant_type, billing_email, status, id],
    );
    res.json({ success: true, data: result.rows[0] });
  } catch (error) {
    res.status(500).json({ success: false, message: "Error updating tenant" });
  }
});

router.get("/stats", async (req, res) => {
  try {
    const stats = await pool.query(`
            SELECT
                (SELECT COUNT(*) FROM hospital_tenant WHERE tenant_type = 'Internal_Department' AND status = 'Active') as active_staff,
                (SELECT COUNT(*) FROM hospital_tenant WHERE tenant_type = 'External_Clinic' AND status = 'Active') as active_tenants,
                (SELECT COUNT(*) FROM tenant_contract WHERE status = 'Active') as active_contracts,
                COALESCE((SELECT SUM(monthly_rate) FROM tenant_contract WHERE status = 'Active'), 0) as total_monthly_revenue,
                (SELECT COUNT(*) FROM tenant_contract WHERE end_date <= CURRENT_DATE + INTERVAL '30 days' AND status = 'Active') as expiring_soon
        `);
    res.json({ success: true, data: stats.rows[0] });
  } catch (error) {
    res.status(500).json({ success: false, message: "Error fetching stats" });
  }
});

export default router;
