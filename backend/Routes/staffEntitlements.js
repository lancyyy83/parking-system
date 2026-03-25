import express from "express";
import pool from "../db.js";

const router = express.Router();

// ==========================================
// STAFF ENTITLEMENT ROUTES
// ==========================================

// GET all staff entitlements
router.get('/entitlements', async (req, res) => {
  try {
    const { tenant_id, vehicle_id, status } = req.query;
    
    let query = `
      SELECT 
        e.entitlement_id,
        e.tenant_id,
        e.vehicle_id,
        e.priority_level,
        e.shift_rules,
        e.payroll_deduction,
        e.status,
        t.name as tenant_name,
        t.tenant_type,
        v.plate_number,
        v.vehicle_type,
        v.model,
        v.color
      FROM staff_entitlement e
      LEFT JOIN hospital_tenant t ON e.tenant_id = t.tenant_id
      LEFT JOIN vehicle v ON e.vehicle_id = v.vehicle_id
      WHERE 1=1
    `;
    
    const params = [];
    
    if (tenant_id) {
      query += ` AND e.tenant_id = $${params.length + 1}`;
      params.push(tenant_id);
    }
    
    if (vehicle_id) {
      query += ` AND e.vehicle_id = $${params.length + 1}`;
      params.push(vehicle_id);
    }
    
    if (status && status !== 'all') {
      query += ` AND e.status = $${params.length + 1}`;
      params.push(status);
    }
    
    query += ` ORDER BY e.priority_level DESC, e.entitlement_id DESC`;
    
    const result = await pool.query(query, params);
    
    res.json({
      success: true,
      data: result.rows
    });
  } catch (error) {
    console.error('Error fetching entitlements:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching entitlements',
      error: error.message
    });
  }
});

// GET single entitlement
router.get('/entitlements/:id', async (req, res) => {
  try {
    const { id } = req.params;
    
    const result = await pool.query(`
      SELECT 
        e.entitlement_id,
        e.tenant_id,
        e.vehicle_id,
        e.priority_level,
        e.shift_rules,
        e.payroll_deduction,
        e.status,
        t.name as tenant_name,
        t.tenant_type,
        v.plate_number,
        v.vehicle_type,
        v.model,
        v.color
      FROM staff_entitlement e
      LEFT JOIN hospital_tenant t ON e.tenant_id = t.tenant_id
      LEFT JOIN vehicle v ON e.vehicle_id = v.vehicle_id
      WHERE e.entitlement_id = $1
    `, [id]);
    
    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Entitlement not found'
      });
    }
    
    res.json({
      success: true,
      data: result.rows[0]
    });
  } catch (error) {
    console.error('Error fetching entitlement:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching entitlement',
      error: error.message
    });
  }
});

// CREATE staff entitlement
router.post('/entitlements', async (req, res) => {
  try {
    const { 
      tenant_id, 
      vehicle_id, 
      priority_level = 3, 
      shift_rules = { days: 'all', hours: '24/7' }, 
      payroll_deduction = false, 
      status = 'Active' 
    } = req.body;
    
    // Validate required fields
    if (!tenant_id || !vehicle_id) {
      return res.status(400).json({
        success: false,
        message: 'tenant_id and vehicle_id are required'
      });
    }
    
    // Check if tenant exists
    const tenantExists = await pool.query(
      'SELECT tenant_id FROM hospital_tenant WHERE tenant_id = $1',
      [tenant_id]
    );
    
    if (tenantExists.rows.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Tenant not found'
      });
    }
    
    // Check if vehicle exists
    const vehicleExists = await pool.query(
      'SELECT vehicle_id FROM vehicle WHERE vehicle_id = $1',
      [vehicle_id]
    );
    
    if (vehicleExists.rows.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Vehicle not found'
      });
    }
    
    // Check for duplicate active entitlement
    const duplicate = await pool.query(`
      SELECT entitlement_id FROM staff_entitlement 
      WHERE vehicle_id = $1 AND status = 'Active'
    `, [vehicle_id]);
    
    if (duplicate.rows.length > 0) {
      return res.status(400).json({
        success: false,
        message: 'This vehicle already has an active entitlement'
      });
    }
    
    const result = await pool.query(`
      INSERT INTO staff_entitlement (
        tenant_id, vehicle_id, priority_level, shift_rules, 
        payroll_deduction, status
      ) VALUES ($1, $2, $3, $4, $5, $6)
      RETURNING *
    `, [tenant_id, vehicle_id, priority_level, JSON.stringify(shift_rules), payroll_deduction, status]);
    
    res.status(201).json({
      success: true,
      message: 'Staff entitlement created successfully',
      data: result.rows[0]
    });
  } catch (error) {
    console.error('Error creating entitlement:', error);
    res.status(500).json({
      success: false,
      message: 'Error creating entitlement',
      error: error.message
    });
  }
});

// UPDATE staff entitlement
router.put('/entitlements/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { 
      tenant_id, vehicle_id, priority_level, 
      shift_rules, payroll_deduction, status 
    } = req.body;
    
    const exists = await pool.query(
      'SELECT entitlement_id FROM staff_entitlement WHERE entitlement_id = $1',
      [id]
    );
    
    if (exists.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Entitlement not found'
      });
    }
    
    const result = await pool.query(`
      UPDATE staff_entitlement
      SET 
        tenant_id = COALESCE($1, tenant_id),
        vehicle_id = COALESCE($2, vehicle_id),
        priority_level = COALESCE($3, priority_level),
        shift_rules = COALESCE($4, shift_rules::jsonb),
        payroll_deduction = COALESCE($5, payroll_deduction),
        status = COALESCE($6, status)
      WHERE entitlement_id = $7
      RETURNING *
    `, [tenant_id, vehicle_id, priority_level, shift_rules ? JSON.stringify(shift_rules) : null, payroll_deduction, status, id]);
    
    res.json({
      success: true,
      message: 'Staff entitlement updated successfully',
      data: result.rows[0]
    });
  } catch (error) {
    console.error('Error updating entitlement:', error);
    res.status(500).json({
      success: false,
      message: 'Error updating entitlement',
      error: error.message
    });
  }
});

// DELETE staff entitlement (soft delete)
router.delete('/entitlements/:id', async (req, res) => {
  try {
    const { id } = req.params;
    
    const result = await pool.query(`
      UPDATE staff_entitlement 
      SET status = 'Inactive' 
      WHERE entitlement_id = $1 
      RETURNING entitlement_id, status
    `, [id]);
    
    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Entitlement not found'
      });
    }
    
    res.json({
      success: true,
      message: 'Staff entitlement deactivated successfully',
      data: result.rows[0]
    });
  } catch (error) {
    console.error('Error deleting entitlement:', error);
    res.status(500).json({
      success: false,
      message: 'Error deleting entitlement',
      error: error.message
    });
  }
});

// ==========================================
// TENANT ALLOCATION ROUTES
// ==========================================

// GET all tenant allocations
router.get('/allocations', async (req, res) => {
  try {
    const { tenant_id, zone_name } = req.query;
    
    let query = `
      SELECT 
        a.allocation_id,
        a.tenant_id,
        a.zone_name,
        a.allocated_spaces,
        t.name as tenant_name,
        t.tenant_type,
        (SELECT COUNT(*) FROM staff_entitlement WHERE tenant_id = a.tenant_id AND status = 'Active') as active_entitlements
      FROM tenant_allocation a
      LEFT JOIN hospital_tenant t ON a.tenant_id = t.tenant_id
      WHERE 1=1
    `;
    
    const params = [];
    
    if (tenant_id) {
      query += ` AND a.tenant_id = $${params.length + 1}`;
      params.push(tenant_id);
    }
    
    if (zone_name) {
      query += ` AND a.zone_name = $${params.length + 1}`;
      params.push(zone_name);
    }
    
    query += ` ORDER BY a.zone_name ASC`;
    
    const result = await pool.query(query, params);
    
    res.json({
      success: true,
      data: result.rows
    });
  } catch (error) {
    console.error('Error fetching allocations:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching allocations',
      error: error.message
    });
  }
});

// GET single allocation
router.get('/allocations/:id', async (req, res) => {
  try {
    const { id } = req.params;
    
    const result = await pool.query(`
      SELECT 
        a.allocation_id,
        a.tenant_id,
        a.zone_name,
        a.allocated_spaces,
        t.name as tenant_name,
        t.tenant_type
      FROM tenant_allocation a
      LEFT JOIN hospital_tenant t ON a.tenant_id = t.tenant_id
      WHERE a.allocation_id = $1
    `, [id]);
    
    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Allocation not found'
      });
    }
    
    res.json({
      success: true,
      data: result.rows[0]
    });
  } catch (error) {
    console.error('Error fetching allocation:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching allocation',
      error: error.message
    });
  }
});

// CREATE tenant allocation
router.post('/allocations', async (req, res) => {
  try {
    const { tenant_id, zone_name, allocated_spaces } = req.body;
    
    if (!tenant_id || !zone_name || allocated_spaces === undefined) {
      return res.status(400).json({
        success: false,
        message: 'tenant_id, zone_name, and allocated_spaces are required'
      });
    }
    
    if (allocated_spaces < 0) {
      return res.status(400).json({
        success: false,
        message: 'allocated_spaces must be 0 or greater'
      });
    }
    
    // Check if tenant exists
    const tenantExists = await pool.query(
      'SELECT tenant_id FROM hospital_tenant WHERE tenant_id = $1',
      [tenant_id]
    );
    
    if (tenantExists.rows.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Tenant not found'
      });
    }
    
    // Check for duplicate allocation
    const duplicate = await pool.query(`
      SELECT allocation_id FROM tenant_allocation 
      WHERE tenant_id = $1 AND zone_name = $2
    `, [tenant_id, zone_name]);
    
    if (duplicate.rows.length > 0) {
      return res.status(400).json({
        success: false,
        message: 'Allocation already exists for this tenant and zone'
      });
    }
    
    const result = await pool.query(`
      INSERT INTO tenant_allocation (tenant_id, zone_name, allocated_spaces)
      VALUES ($1, $2, $3)
      RETURNING *
    `, [tenant_id, zone_name, allocated_spaces]);
    
    res.status(201).json({
      success: true,
      message: 'Tenant allocation created successfully',
      data: result.rows[0]
    });
  } catch (error) {
    console.error('Error creating allocation:', error);
    res.status(500).json({
      success: false,
      message: 'Error creating allocation',
      error: error.message
    });
  }
});

// UPDATE tenant allocation
router.put('/allocations/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { zone_name, allocated_spaces } = req.body;
    
    const exists = await pool.query(
      'SELECT allocation_id FROM tenant_allocation WHERE allocation_id = $1',
      [id]
    );
    
    if (exists.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Allocation not found'
      });
    }
    
    if (allocated_spaces !== undefined && allocated_spaces < 0) {
      return res.status(400).json({
        success: false,
        message: 'allocated_spaces must be 0 or greater'
      });
    }
    
    const result = await pool.query(`
      UPDATE tenant_allocation
      SET 
        zone_name = COALESCE($1, zone_name),
        allocated_spaces = COALESCE($2, allocated_spaces)
      WHERE allocation_id = $3
      RETURNING *
    `, [zone_name, allocated_spaces, id]);
    
    res.json({
      success: true,
      message: 'Tenant allocation updated successfully',
      data: result.rows[0]
    });
  } catch (error) {
    console.error('Error updating allocation:', error);
    res.status(500).json({
      success: false,
      message: 'Error updating allocation',
      error: error.message
    });
  }
});

// DELETE tenant allocation
router.delete('/allocations/:id', async (req, res) => {
  try {
    const { id } = req.params;
    
    const result = await pool.query(`
      DELETE FROM tenant_allocation 
      WHERE allocation_id = $1 
      RETURNING allocation_id
    `, [id]);
    
    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Allocation not found'
      });
    }
    
    res.json({
      success: true,
      message: 'Tenant allocation deleted successfully',
      data: result.rows[0]
    });
  } catch (error) {
    console.error('Error deleting allocation:', error);
    res.status(500).json({
      success: false,
      message: 'Error deleting allocation',
      error: error.message
    });
  }
});

// ==========================================
// PARKING MAP DATA ROUTES
// ==========================================

// GET parking spaces with entitlements
router.get('/parking-spaces', async (req, res) => {
  try {
    const { zone_name, status } = req.query;
    
    // Get all active entitlements with tenant and vehicle info
    const entitlements = await pool.query(`
      SELECT 
        e.entitlement_id,
        e.tenant_id,
        e.vehicle_id,
        e.priority_level,
        e.shift_rules,
        t.name as tenant_name,
        v.plate_number,
        v.vehicle_type
      FROM staff_entitlement e
      LEFT JOIN hospital_tenant t ON e.tenant_id = t.tenant_id
      LEFT JOIN vehicle v ON e.vehicle_id = v.vehicle_id
      WHERE e.status = 'Active'
      ORDER BY e.priority_level DESC
    `);
    
    // Get all tenant allocations
    let allocationQuery = `
      SELECT 
        a.allocation_id,
        a.tenant_id,
        a.zone_name,
        a.allocated_spaces,
        t.name as tenant_name
      FROM tenant_allocation a
      LEFT JOIN hospital_tenant t ON a.tenant_id = t.tenant_id
    `;
    
    const allocationParams = [];
    
    if (zone_name) {
      allocationQuery += ` WHERE a.zone_name = $${allocationParams.length + 1}`;
      allocationParams.push(zone_name);
    }
    
    const allocations = await pool.query(allocationQuery, allocationParams);
    
    // Get total parking spaces per zone (you might have a parking_spaces table)
    const totalSpaces = await pool.query(`
      SELECT zone_name, COUNT(*) as total_spaces 
      FROM parking_spaces 
      WHERE status = 'Available' OR status = 'Occupied'
      GROUP BY zone_name
    `);
    
    res.json({
      success: true,
      data: {
        entitlements: entitlements.rows,
        allocations: allocations.rows,
        total_spaces: totalSpaces.rows
      }
    });
  } catch (error) {
    console.error('Error fetching parking map data:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching parking map data',
      error: error.message
    });
  }
});

// GET dashboard stats for parking map
router.get('/dashboard-stats', async (req, res) => {
  try {
    const stats = await pool.query(`
      SELECT
        (SELECT COUNT(*) FROM staff_entitlement WHERE status = 'Active') as total_entitlements,
        (SELECT COUNT(*) FROM staff_entitlement WHERE status = 'Active' AND priority_level = 1) as priority_1_count,
        (SELECT COUNT(*) FROM staff_entitlement WHERE status = 'Active' AND priority_level = 2) as priority_2_count,
        (SELECT COUNT(*) FROM staff_entitlement WHERE status = 'Active' AND priority_level = 3) as priority_3_count,
        (SELECT COUNT(*) FROM staff_entitlement WHERE status = 'Active' AND priority_level >= 4) as priority_4_plus_count,
        (SELECT COUNT(*) FROM tenant_allocation) as total_allocations,
        (SELECT SUM(allocated_spaces) FROM tenant_allocation) as total_allocated_spaces
    `);
    
    res.json({
      success: true,
      data: stats.rows[0]
    });
  } catch (error) {
    console.error('Error fetching dashboard stats:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching dashboard stats',
      error: error.message
    });
  }
});

export default router;