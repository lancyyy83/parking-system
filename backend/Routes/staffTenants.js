import express from "express";
import pool from "../db.js";
import { authenticateToken } from "./authmiddleware.js";
import { withAuditTransaction } from "./dbHelper.js";

<<<<<<< HEAD


=======
>>>>>>> c054a0000586b42e27d352e60491f1388db2c191

const router = express.Router();


<<<<<<< HEAD


=======
>>>>>>> c054a0000586b42e27d352e60491f1388db2c191
// ==========================================
// STAFF ROUTES (Internal_Department)
// ==========================================


<<<<<<< HEAD


router.get("/staff", authenticateToken, async (req, res) => {
  try {
    const { search } = req.query;
    let query = `
            SELECT tenant_id, name, tenant_type, billing_email, status
            FROM test.hospital_tenant
            WHERE tenant_type = 'Internal_Department'
        `;
    const params = [];




=======
router.get("/staff", authenticateToken, async (req, res) => {
  try {
    const { search } = req.query;
    let query = `
            SELECT tenant_id, name, tenant_type, billing_email, status
            FROM test.hospital_tenant
            WHERE tenant_type = 'Internal_Department'
        `;
    const params = [];


>>>>>>> c054a0000586b42e27d352e60491f1388db2c191
    if (search && search.trim()) {
      query += ` AND (name ILIKE $1 OR billing_email ILIKE $1)`;
      params.push(`%${search}%`);
    }


<<<<<<< HEAD


=======
>>>>>>> c054a0000586b42e27d352e60491f1388db2c191
    query += ` ORDER BY name ASC`;
    const result = await pool.query(query, params);


<<<<<<< HEAD


=======
>>>>>>> c054a0000586b42e27d352e60491f1388db2c191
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


<<<<<<< HEAD


=======
>>>>>>> c054a0000586b42e27d352e60491f1388db2c191
    res.json({ success: true, data: staff });
  } catch (error) {
    console.error("Error fetching staff:", error);
    res.status(500).json({ success: false, message: "Error fetching staff", error: error.message });
  }
});


<<<<<<< HEAD


=======
>>>>>>> c054a0000586b42e27d352e60491f1388db2c191
// ==========================================
// TENANTS ROUTES (External_Clinic)
// ==========================================


<<<<<<< HEAD


router.get("/tenants", authenticateToken, async (req, res) => {
  try {
    const { search } = req.query;
    let query = `
            SELECT tenant_id, name, tenant_type, billing_email, status
            FROM test.hospital_tenant
            WHERE tenant_type = 'External_Clinic'
        `;
    const params = [];




=======
router.get("/tenants", authenticateToken, async (req, res) => {
  try {
    const { search } = req.query;
    let query = `
            SELECT tenant_id, name, tenant_type, billing_email, status
            FROM test.hospital_tenant
            WHERE tenant_type = 'External_Clinic'
        `;
    const params = [];


>>>>>>> c054a0000586b42e27d352e60491f1388db2c191
    if (search && search.trim()) {
      query += ` AND (name ILIKE $1 OR billing_email ILIKE $1)`;
      params.push(`%${search}%`);
    }


<<<<<<< HEAD


=======
>>>>>>> c054a0000586b42e27d352e60491f1388db2c191
    query += ` ORDER BY name ASC`;
    const result = await pool.query(query, params);


<<<<<<< HEAD


=======
>>>>>>> c054a0000586b42e27d352e60491f1388db2c191
    const tenantsWithContracts = await Promise.all(
      result.rows.map(async (tenant) => {
        const contractCount = await pool.query(
          "SELECT COUNT(*) FROM test.tenant_contract WHERE tenant_id = $1 AND status = $2",
          [tenant.tenant_id, "Active"],
        );
        return {
          ...tenant,
          contract_count: parseInt(contractCount.rows[0].count),
          staff_count: 0,
        };
      }),
    );


<<<<<<< HEAD


=======
>>>>>>> c054a0000586b42e27d352e60491f1388db2c191
    res.json({ success: true, data: tenantsWithContracts });
  } catch (error) {
    console.error("Error fetching tenants:", error);
    res.status(500).json({ success: false, message: "Error fetching tenants" });
  }
});


<<<<<<< HEAD


=======
>>>>>>> c054a0000586b42e27d352e60491f1388db2c191
// ==========================================
// ALLOCATIONS ROUTES (The Bridge to Parking Spaces)
// ==========================================


<<<<<<< HEAD


=======
>>>>>>> c054a0000586b42e27d352e60491f1388db2c191
// Get specific tenant's space allocations
router.get("/:id/allocations", authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const result = await pool.query(`
      SELECT a.*, z.name as zone_name
      FROM test.zone_allocation a
      JOIN test.parking_zone z ON a.zone_id = z.zone_id
      WHERE a.tenant_id = $1
    `, [id]);
    res.json({ success: true, data: result.rows });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});


<<<<<<< HEAD


=======
>>>>>>> c054a0000586b42e27d352e60491f1388db2c191
// Save/Update allocations
router.post("/allocations", authenticateToken, async (req, res) => {
  await withAuditTransaction(req, res, async (client) => {
    const { tenant_id, allocations } = req.body;


<<<<<<< HEAD


=======
>>>>>>> c054a0000586b42e27d352e60491f1388db2c191
    // 1. Wipe existing allocations for this tenant to do a clean replace
    await client.query(`DELETE FROM test.zone_allocation WHERE tenant_id = $1`, [tenant_id]);


<<<<<<< HEAD


=======
>>>>>>> c054a0000586b42e27d352e60491f1388db2c191
    // 2. Insert the new ones (only if they allocated more than 0 spaces)
    for (const alloc of allocations) {
      if (alloc.allocated_spaces > 0) {
        await client.query(`
          INSERT INTO test.zone_allocation (tenant_id, zone_id, allocated_spaces)
          VALUES ($1, $2, $3)
        `, [tenant_id, alloc.zone_id, alloc.allocated_spaces]);
      }
    }


<<<<<<< HEAD


=======
>>>>>>> c054a0000586b42e27d352e60491f1388db2c191
    res.json({ success: true, message: "Space allocations updated successfully!" });
  });
});


<<<<<<< HEAD


=======
>>>>>>> c054a0000586b42e27d352e60491f1388db2c191
// ==========================================
// CONTRACTS ROUTES
// ==========================================


<<<<<<< HEAD


router.get("/contracts", authenticateToken, async (req, res) => {
  try {
    const { search } = req.query;
    let query = `
            SELECT
                c.contract_id, c.tenant_id, c.start_date, c.end_date,
                c.monthly_rate, c.max_slots, c.status,
                t.name as tenant_name, t.tenant_type,
                (c.end_date::date - CURRENT_DATE::date) as days_remaining
            FROM test.tenant_contract c
            LEFT JOIN test.hospital_tenant t ON c.tenant_id = t.tenant_id
            WHERE t.tenant_type = 'External_Clinic'
        `;
    const params = [];




=======
router.get("/contracts", authenticateToken, async (req, res) => {
  try {
    const { search } = req.query;
    let query = `
            SELECT
                c.contract_id, c.tenant_id, c.start_date, c.end_date,
                c.monthly_rate, c.max_slots, c.status,
                t.name as tenant_name, t.tenant_type,
                (c.end_date::date - CURRENT_DATE::date) as days_remaining
            FROM test.tenant_contract c
            LEFT JOIN test.hospital_tenant t ON c.tenant_id = t.tenant_id
            WHERE t.tenant_type = 'External_Clinic'
        `;
    const params = [];


>>>>>>> c054a0000586b42e27d352e60491f1388db2c191
    if (search && search.trim()) {
      query += ` AND t.name ILIKE $1`;
      params.push(`%${search}%`);
    }


<<<<<<< HEAD


=======
>>>>>>> c054a0000586b42e27d352e60491f1388db2c191
    query += ` ORDER BY c.end_date ASC`;
    const result = await pool.query(query, params);


<<<<<<< HEAD


=======
>>>>>>> c054a0000586b42e27d352e60491f1388db2c191
    const updatedContracts = result.rows.map((contract) => {
      let computedStatus = contract.status;
      if (contract.status === "Active") {
        if (contract.days_remaining < 0) computedStatus = "Expired";
        else if (contract.days_remaining <= 30) computedStatus = "Expiring";
      }
      return { ...contract, computed_status: computedStatus };
    });


<<<<<<< HEAD


=======
>>>>>>> c054a0000586b42e27d352e60491f1388db2c191
    res.json({ success: true, data: updatedContracts });
  } catch (error) {
    console.error("Error fetching contracts:", error);
    res.status(500).json({ success: false, message: "Error fetching contracts" });
  }
});


<<<<<<< HEAD


=======
>>>>>>> c054a0000586b42e27d352e60491f1388db2c191
router.post("/contracts", authenticateToken, async (req, res) => {
  await withAuditTransaction(req, res, async (client) => {
    const { tenant_id, start_date, end_date, monthly_rate, max_slots, status = "Inactive" } = req.body;


<<<<<<< HEAD


=======
>>>>>>> c054a0000586b42e27d352e60491f1388db2c191
    if (!tenant_id || !start_date || !end_date || !monthly_rate || !max_slots) {
      throw new Error("Missing required fields");
    }


<<<<<<< HEAD


=======
>>>>>>> c054a0000586b42e27d352e60491f1388db2c191
    const tenantCheck = await client.query("SELECT tenant_type FROM test.hospital_tenant WHERE tenant_id = $1", [tenant_id]);
    if (tenantCheck.rows.length === 0) throw new Error("Tenant not found");
    if (tenantCheck.rows[0].tenant_type !== "External_Clinic") throw new Error("Only External Clinics can have contracts");


<<<<<<< HEAD


=======
>>>>>>> c054a0000586b42e27d352e60491f1388db2c191
    const start = new Date(start_date);
    const end = new Date(end_date);
    const today = new Date();
    today.setHours(0, 0, 0, 0);


<<<<<<< HEAD


    if (end <= start) throw new Error("End date must be after start date");




=======
    if (end <= start) throw new Error("End date must be after start date");


>>>>>>> c054a0000586b42e27d352e60491f1388db2c191
    const overlapping = await client.query(`
      SELECT contract_id FROM test.tenant_contract
      WHERE tenant_id = $1 AND status = 'Active'
      AND (
          (start_date <= $2 AND end_date >= $2) OR
          (start_date <= $3 AND end_date >= $3) OR
          (start_date >= $2 AND end_date <= $3)
      )`, [tenant_id, start_date, end_date]);


<<<<<<< HEAD


    if (overlapping.rows.length > 0) throw new Error("Contract overlaps with an existing active contract");



=======
    if (overlapping.rows.length > 0) throw new Error("Contract overlaps with an existing active contract");

>>>>>>> c054a0000586b42e27d352e60491f1388db2c191

    let finalStatus = status;
    if (status === "Active") {
      if (start <= today && end >= today) finalStatus = "Active";
      else if (start > today) finalStatus = "Pending";
      else finalStatus = "Expired";
    }


<<<<<<< HEAD


=======
>>>>>>> c054a0000586b42e27d352e60491f1388db2c191
    const result = await client.query(`
      INSERT INTO test.tenant_contract (tenant_id, start_date, end_date, monthly_rate, max_slots, status)
      VALUES ($1, $2, $3, $4, $5, $6) RETURNING *
    `, [tenant_id, start_date, end_date, monthly_rate, max_slots, finalStatus]);


<<<<<<< HEAD


=======
>>>>>>> c054a0000586b42e27d352e60491f1388db2c191
    res.status(201).json({ success: true, message: "Contract created successfully", data: result.rows[0] });
  });
});


<<<<<<< HEAD


router.put("/contracts/:id", authenticateToken, async (req, res) => {
  await withAuditTransaction(req, res, async (client) => {
    const { id } = req.params;
    const { start_date, end_date, monthly_rate, max_slots, status } = req.body;




=======
router.put("/contracts/:id", authenticateToken, async (req, res) => {
  await withAuditTransaction(req, res, async (client) => {
    const { id } = req.params;
    const { start_date, end_date, monthly_rate, max_slots, status } = req.body;


>>>>>>> c054a0000586b42e27d352e60491f1388db2c191
    const result = await client.query(`
      UPDATE test.tenant_contract
      SET start_date = COALESCE($1, start_date), end_date = COALESCE($2, end_date),
          monthly_rate = COALESCE($3, monthly_rate), max_slots = COALESCE($4, max_slots),
          status = COALESCE($5, status)
      WHERE contract_id = $6 RETURNING *
    `, [start_date, end_date, monthly_rate, max_slots, status, id]);


<<<<<<< HEAD


    if (result.rows.length === 0) throw new Error("Contract not found");




=======
    if (result.rows.length === 0) throw new Error("Contract not found");


>>>>>>> c054a0000586b42e27d352e60491f1388db2c191
    res.json({ success: true, message: "Contract updated successfully", data: result.rows[0] });
  });
});


<<<<<<< HEAD


=======
>>>>>>> c054a0000586b42e27d352e60491f1388db2c191
router.delete("/contracts/:id", authenticateToken, async (req, res) => {
  await withAuditTransaction(req, res, async (client) => {
    const result = await client.query("DELETE FROM test.tenant_contract WHERE contract_id = $1 RETURNING contract_id", [req.params.id]);
    if (result.rows.length === 0) throw new Error("Contract not found");
    res.json({ success: true, message: "Contract deleted successfully" });
  });
});


<<<<<<< HEAD


=======
>>>>>>> c054a0000586b42e27d352e60491f1388db2c191
// ==========================================
// TENANT MANAGEMENT
// ==========================================


<<<<<<< HEAD


router.post("/", authenticateToken, async (req, res) => {
  await withAuditTransaction(req, res, async (client) => {
    const { name, tenant_type, billing_email, status = "Active" } = req.body;
    if (!name || !tenant_type) throw new Error("Name and type required");




=======
router.post("/", authenticateToken, async (req, res) => {
  await withAuditTransaction(req, res, async (client) => {
    const { name, tenant_type, billing_email, status = "Active" } = req.body;
    if (!name || !tenant_type) throw new Error("Name and type required");


>>>>>>> c054a0000586b42e27d352e60491f1388db2c191
    const result = await client.query(`
      INSERT INTO test.hospital_tenant (name, tenant_type, billing_email, status)
      VALUES ($1, $2, $3, $4) RETURNING *
    `, [name, tenant_type, billing_email, status]);


<<<<<<< HEAD


=======
>>>>>>> c054a0000586b42e27d352e60491f1388db2c191
    res.status(201).json({ success: true, data: result.rows[0] });
  });
});


<<<<<<< HEAD


=======
>>>>>>> c054a0000586b42e27d352e60491f1388db2c191
router.put("/:id", authenticateToken, async (req, res) => {
  await withAuditTransaction(req, res, async (client) => {
    const { name, tenant_type, billing_email, status } = req.body;
    const result = await client.query(`
      UPDATE test.hospital_tenant
      SET name = COALESCE($1, name), tenant_type = COALESCE($2, tenant_type),
          billing_email = COALESCE($3, billing_email), status = COALESCE($4, status)
      WHERE tenant_id = $5 RETURNING *
    `, [name, tenant_type, billing_email, status, req.params.id]);
   
    res.json({ success: true, data: result.rows[0] });
  });
});


<<<<<<< HEAD


=======
>>>>>>> c054a0000586b42e27d352e60491f1388db2c191
router.get("/stats", authenticateToken, async (req, res) => {
  try {
    const stats = await pool.query(`
      SELECT
        (SELECT COUNT(*) FROM test.hospital_tenant WHERE tenant_type = 'Internal_Department' AND status = 'Active') as active_staff,
        (SELECT COUNT(*) FROM test.hospital_tenant WHERE tenant_type = 'External_Clinic' AND status = 'Active') as active_tenants,
        (SELECT COUNT(*) FROM test.tenant_contract WHERE status = 'Active') as active_contracts,
        COALESCE((SELECT SUM(monthly_rate) FROM test.tenant_contract WHERE status = 'Active'), 0) as total_monthly_revenue,
        (SELECT COUNT(*) FROM test.tenant_contract WHERE end_date <= CURRENT_DATE + INTERVAL '30 days' AND status = 'Active') as expiring_soon
<<<<<<< HEAD
=======
    `);
    res.json({ success: true, data: stats.rows[0] });
  } catch (error) {
    res.status(500).json({ success: false, message: "Error fetching stats" });
  }
});


// ==========================================
// VISUAL MAP: TOGGLE SPACE ASSIGNMENT
// ==========================================
router.patch("/assign-space/:space_id", authenticateToken, async (req, res) => {
  await withAuditTransaction(req, res, async (client) => {
    const { space_id } = req.params;
    const { tenant_id } = req.body;


    // 👉 THE BACKEND GUARD: Enforce Contract Limits
    if (tenant_id) { // If we are assigning (not unassigning)
        const limitCheck = await client.query(`
            SELECT c.max_slots, t.tenant_type, t.status as tenant_status,
            (SELECT COUNT(*) FROM test.parkingspace WHERE exclusive_tenant_id = $1) as current_count
            FROM test.hospital_tenant t
            LEFT JOIN test.tenant_contract c ON t.tenant_id = c.tenant_id AND c.status = 'Active'
            WHERE t.tenant_id = $1
        `, [tenant_id]);


        if (limitCheck.rows.length > 0) {
            const { max_slots, tenant_type, current_count, tenant_status } = limitCheck.rows[0];
           
            if (tenant_status !== 'Active') {
                throw new Error(`Cannot assign spaces. This tenant's account is currently ${tenant_status}.`);
            }


            if (tenant_type === 'External_Clinic') {
                if (!max_slots) throw new Error("This clinic does not have an active contract. Please create one first.");
                if (parseInt(current_count) >= parseInt(max_slots)) {
                    throw new Error(`Contract Limit Reached! They are only allowed ${max_slots} bays.`);
                }
            }
        }
    }


    // If all checks pass, update the space
    await client.query(`
      UPDATE test.parkingspace
      SET exclusive_tenant_id = $1
      WHERE space_id = $2
    `, [tenant_id || null, space_id]);


    res.json({ success: true, message: "Space assignment updated" });
  });
});


// GET: Fetch Tenant Contract Limit for UI
router.get("/:id/contract-limit", authenticateToken, async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT c.max_slots
            FROM test.tenant_contract c
            WHERE c.tenant_id = $1 AND c.status = 'Active' LIMIT 1
        `, [req.params.id]);
        res.json({ success: true, max_slots: result.rows.length > 0 ? result.rows[0].max_slots : null });
    } catch (err) {
        res.status(500).json({ success: false, error: err.message });
    }
});


// GET all spaces with tenant info for the visual map
router.get("/map-data", authenticateToken, async (req, res) => {
  try {
    const lots = await pool.query('SELECT * FROM test.parkinglot ORDER BY lot_id ASC');
    const zones = await pool.query('SELECT * FROM test.parking_zone ORDER BY lot_id, name ASC');
    const spaces = await pool.query(`
      SELECT s.*, t.name as tenant_name
      FROM test.parkingspace s
      LEFT JOIN test.hospital_tenant t ON s.exclusive_tenant_id = t.tenant_id
      ORDER BY s.space_code ASC
    `);
   
    res.json({ success: true, lots: lots.rows, zones: zones.rows, spaces: spaces.rows });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});


// ==========================================
// VEHICLE MANAGEMENT
// ==========================================


// GET: Fetch all vehicles registered to this staff/tenant
router.get("/:id/vehicles", authenticateToken, async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT v.vehicle_id, v.plate_number, v.brand, v.model, v.color, vt.type_name
      FROM test.vehicle v
      LEFT JOIN test.vehicle_types vt ON v.type_id = vt.type_id
      WHERE v.tenant_id = $1
      ORDER BY v.plate_number ASC
    `, [req.params.id]);
    res.json({ success: true, data: result.rows });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// GET: Fetch vehicle types (for dropdown)
router.get("/vehicle-types", authenticateToken, async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT type_id, type_name
      FROM test.vehicle_types
      ORDER BY type_name ASC
>>>>>>> c054a0000586b42e27d352e60491f1388db2c191
    `);
    res.json({ success: true, data: stats.rows[0] });
  } catch (error) {
    res.status(500).json({ success: false, message: "Error fetching stats" });
  }
});

<<<<<<< HEAD



// ==========================================
// VISUAL MAP: TOGGLE SPACE ASSIGNMENT
// ==========================================
router.patch("/assign-space/:space_id", authenticateToken, async (req, res) => {
  await withAuditTransaction(req, res, async (client) => {
    const { space_id } = req.params;
    const { tenant_id } = req.body;




    // 👉 THE BACKEND GUARD: Enforce Contract Limits
    if (tenant_id) { // If we are assigning (not unassigning)
        const limitCheck = await client.query(`
            SELECT c.max_slots, t.tenant_type, t.status as tenant_status,
            (SELECT COUNT(*) FROM test.parkingspace WHERE exclusive_tenant_id = $1) as current_count
            FROM test.hospital_tenant t
            LEFT JOIN test.tenant_contract c ON t.tenant_id = c.tenant_id AND c.status = 'Active'
            WHERE t.tenant_id = $1
        `, [tenant_id]);




        if (limitCheck.rows.length > 0) {
            const { max_slots, tenant_type, current_count, tenant_status } = limitCheck.rows[0];
           
            if (tenant_status !== 'Active') {
                throw new Error(`Cannot assign spaces. This tenant's account is currently ${tenant_status}.`);
            }




            if (tenant_type === 'External_Clinic') {
                if (!max_slots) throw new Error("This clinic does not have an active contract. Please create one first.");
                if (parseInt(current_count) >= parseInt(max_slots)) {
                    throw new Error(`Contract Limit Reached! They are only allowed ${max_slots} bays.`);
                }
            }
        }
    }




    // If all checks pass, update the space
    await client.query(`
      UPDATE test.parkingspace
      SET exclusive_tenant_id = $1
      WHERE space_id = $2
    `, [tenant_id || null, space_id]);




    res.json({ success: true, message: "Space assignment updated" });
  });
});




// GET: Fetch Tenant Contract Limit for UI
router.get("/:id/contract-limit", authenticateToken, async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT c.max_slots
            FROM test.tenant_contract c
            WHERE c.tenant_id = $1 AND c.status = 'Active' LIMIT 1
        `, [req.params.id]);
        res.json({ success: true, max_slots: result.rows.length > 0 ? result.rows[0].max_slots : null });
    } catch (err) {
        res.status(500).json({ success: false, error: err.message });
    }
});




// GET all spaces with tenant info for the visual map
router.get("/map-data", authenticateToken, async (req, res) => {
  try {
    const lots = await pool.query('SELECT * FROM test.parkinglot ORDER BY lot_id ASC');
    const zones = await pool.query('SELECT * FROM test.parking_zone ORDER BY lot_id, name ASC');
    const spaces = await pool.query(`
      SELECT s.*, t.name as tenant_name
      FROM test.parkingspace s
      LEFT JOIN test.hospital_tenant t ON s.exclusive_tenant_id = t.tenant_id
      ORDER BY s.space_code ASC
    `);
   
    res.json({ success: true, lots: lots.rows, zones: zones.rows, spaces: spaces.rows });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});




// ==========================================
// VEHICLE MANAGEMENT
// ==========================================




// GET: Fetch all vehicles registered to this staff/tenant
router.get("/:id/vehicles", authenticateToken, async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT v.vehicle_id, v.plate_number, v.brand, v.model, v.color, vt.type_name
      FROM test.vehicle v
      LEFT JOIN test.vehicle_types vt ON v.type_id = vt.type_id
      WHERE v.tenant_id = $1
      ORDER BY v.plate_number ASC
    `, [req.params.id]);
    res.json({ success: true, data: result.rows });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});




=======
    res.json({
      success: true,
      data: result.rows
    });
  } catch (error) {
    console.error("Error fetching vehicle types:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch vehicle types",
      error: error.message
    });
  }
});


>>>>>>> c054a0000586b42e27d352e60491f1388db2c191
// POST: Register a vehicle to this staff/tenant
router.post("/:id/vehicles", authenticateToken, async (req, res) => {
  await withAuditTransaction(req, res, async (client) => {
    const tenant_id = req.params.id;
    const { plate_number, type_id, brand, model, color } = req.body;


<<<<<<< HEAD


=======
>>>>>>> c054a0000586b42e27d352e60491f1388db2c191
    // 1. Check if the plate is already in the database
    const existing = await client.query('SELECT vehicle_id, tenant_id FROM test.vehicle WHERE plate_number = $1', [plate_number.toUpperCase()]);


<<<<<<< HEAD


=======
>>>>>>> c054a0000586b42e27d352e60491f1388db2c191
    if (existing.rows.length > 0) {
      // If the vehicle exists but belongs to someone else, block it
      if (existing.rows[0].tenant_id && existing.rows[0].tenant_id != tenant_id) {
        throw new Error("This plate number is already registered to another staff member or clinic.");
      }
      // If it exists but is unregistered, update it to belong to this tenant
      await client.query(`
        UPDATE test.vehicle
        SET tenant_id = $1, type_id = COALESCE($2, type_id), brand = COALESCE($3, brand),
            model = COALESCE($4, model), color = COALESCE($5, color)
        WHERE plate_number = $6
      `, [tenant_id, type_id || null, brand, model, color, plate_number.toUpperCase()]);
    } else {
      // 2. If it's a brand new plate, insert it
      await client.query(`
        INSERT INTO test.vehicle (plate_number, type_id, brand, model, color, tenant_id)
        VALUES ($1, $2, $3, $4, $5, $6)
      `, [plate_number.toUpperCase(), type_id || 1, brand, model, color, tenant_id]);
    }


<<<<<<< HEAD


=======
>>>>>>> c054a0000586b42e27d352e60491f1388db2c191
    res.json({ success: true, message: "Vehicle registered successfully!" });
  });
});


<<<<<<< HEAD


=======
>>>>>>> c054a0000586b42e27d352e60491f1388db2c191
// DELETE: Unlink a vehicle (Doesn't delete the car history, just removes ownership)
router.delete("/:id/vehicles/:plate", authenticateToken, async (req, res) => {
  await withAuditTransaction(req, res, async (client) => {
    await client.query(`
      UPDATE test.vehicle SET tenant_id = NULL
      WHERE plate_number = $1 AND tenant_id = $2
    `, [req.params.plate, req.params.id]);
   
    res.json({ success: true, message: "Vehicle unlinked." });
  });
});
<<<<<<< HEAD
export default router;
=======
export default router;

>>>>>>> c054a0000586b42e27d352e60491f1388db2c191
