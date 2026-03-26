import express from "express";
import pool from "../db.js";

const router = express.Router();

// ==========================================
// STAFF ROUTES (Internal_Department)
// ==========================================

// GET all staff
router.get('/staff', async (req, res) => {
    try {
        const { search } = req.query;

        let query = `
      SELECT 
        tenant_id,
        name,
        tenant_type,
        billing_email,
        status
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

        // Map to staff format
        const staff = result.rows.map(row => ({
            staff_id: row.tenant_id,
            name: row.name,
            email: row.billing_email,
            tenant_type: row.tenant_type,
            status: row.status,
            position: 'Staff', // Default value
            department: 'Internal',
            plate_number: null,
            verification_status: row.status === 'Active' ? 'Verified' : 'Pending'
        }));

        res.json({
            success: true,
            data: staff
        });
    } catch (error) {
        console.error('Error fetching staff:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching staff',
            error: error.message
        });
    }
});

// ==========================================
// TENANTS ROUTES (External_Clinic)
// ==========================================

// GET all tenants
router.get('/tenants', async (req, res) => {
    try {
        const { search } = req.query;

        let query = `
      SELECT 
        tenant_id,
        name,
        tenant_type,
        billing_email,
        status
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

        // Get contract counts for each tenant
        const tenantsWithContracts = await Promise.all(
            result.rows.map(async (tenant) => {
                const contractCount = await pool.query(
                    'SELECT COUNT(*) FROM tenant_contract WHERE tenant_id = $1 AND status = $2',
                    [tenant.tenant_id, 'Active']
                );

                return {
                    ...tenant,
                    contract_count: parseInt(contractCount.rows[0].count),
                    staff_count: 0
                };
            })
        );

        res.json({
            success: true,
            data: tenantsWithContracts
        });
    } catch (error) {
        console.error('Error fetching tenants:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching tenants',
            error: error.message
        });
    }
});

// ==========================================
// VEHICLE ROUTES
// ==========================================

// GET vehicle types (for dropdown)
router.get('/vehicle-types', async (req, res) => {
    try {
        const result = await pool.query(
            'SELECT type_id, name FROM test.vehicle_types ORDER BY type_name'
        );
        
        res.json({ 
            success: true, 
            data: result.rows 
        });
    } catch (error) {
        console.error('Error fetching vehicle types:', error);
        res.status(500).json({ 
            success: false, 
            message: 'Failed to fetch vehicle types',
            error: error.message
        });
    }
});

// ==========================================
// VEHICLE ROUTES - CLEAN VERSION
// ==========================================

// ==========================================
// VEHICLE ROUTES - CLEAN VERSION (JavaScript)
// ==========================================

// POST - Register a new vehicle
router.post('/vehicles', async (req, res) => {
    try {
        const { 
            plate_number, 
            vehicle_type = 'Car', 
            brand, 
            model, 
            color, 
            tenant_id 
        } = req.body;

        if (!plate_number || !tenant_id) {
            return res.status(400).json({ 
                success: false, 
                message: 'Plate number and tenant_id are required' 
            });
        }

        const cleanPlate = plate_number.toUpperCase().trim();

        // Check for duplicate plate
        const existing = await pool.query(
            `SELECT vehicle_id FROM test.vehicle WHERE plate_number = $1`,
            [cleanPlate]
        );

        if (existing.rows.length > 0) {
            return res.status(400).json({ 
                success: false, 
                message: 'Vehicle with this plate number already exists' 
            });
        }

        // Verify tenant/staff exists
        const tenantCheck = await pool.query(
            `SELECT tenant_id FROM hospital_tenant WHERE tenant_id = $1`,
            [tenant_id]
        );

        if (tenantCheck.rows.length === 0) {
            return res.status(400).json({ 
                success: false, 
                message: 'Staff or Tenant not found' 
            });
        }

        // Get type_id safely
        let type_id = null;
        if (vehicle_type) {
            const typeResult = await pool.query(
                `SELECT type_id FROM test.vehicle_types WHERE type_name ILIKE $1`,
                [vehicle_type]
            );
            if (typeResult.rows.length > 0) {
                type_id = typeResult.rows[0].type_id;
            }
        }

        // Insert vehicle
        const result = await pool.query(`
            INSERT INTO test.vehicle 
                (plate_number, brand, model, color, type_id, tenant_id, is_whitelisted)
            VALUES ($1, $2, $3, $4, $5, $6, true)
            RETURNING *
        `, [
            cleanPlate,
            brand || null,
            model || null,
            color || null,
            type_id,
            tenant_id
        ]);

        res.status(201).json({
            success: true,
            message: 'Vehicle registered successfully',
            data: result.rows[0]
        });

    } catch (error) {
        console.error('=== VEHICLE REGISTRATION ERROR ===');
        console.error(error);
        res.status(500).json({
            success: false,
            message: 'Failed to register vehicle',
            error: error.message || String(error)
        });
    }
});

// ==========================================
// STAFF VEHICLE ROUTES
// ==========================================

// GET vehicles for a specific staff member
router.get('/staff/:staffId/vehicles', async (req, res) => {
    try {
        const { staffId } = req.params;
        
        const result = await pool.query(
            `SELECT v.*, vt.type_name as vehicle_type_name
             FROM test.vehicle v
             LEFT JOIN test.vehicle_types vt ON v.type_id = vt.type_id
             WHERE v.tenant_id = $1
             ORDER BY v.vehicle_id DESC`,
            [staffId]
        );
        
        res.json({ 
            success: true, 
            data: result.rows 
        });
    } catch (error) {
        console.error('Error fetching staff vehicles:', error);
        res.status(500).json({ 
            success: false, 
            message: 'Failed to fetch vehicles',
            error: error.message
        });
    }
});

// ==========================================
// STAFF PARKING SPACE ROUTES
// ==========================================

// GET spaces assigned to a specific staff member
router.get('/staff/:staffId/assigned-spaces', async (req, res) => {
    try {
        const { staffId } = req.params;
        
        const result = await pool.query(
            `SELECT ps.space_id, ps.space_code, ps.space_type, ps.status,
                    pl.name as lot_name, pz.name as zone_name
             FROM test.parkingspace ps
             LEFT JOIN test.parkinglot pl ON ps.lot_id = pl.lot_id
             LEFT JOIN test.parking_zone pz ON ps.zone_id = pz.zone_id
             WHERE ps.exclusive_tenant_id = $1
             ORDER BY pl.name, ps.space_code`,
            [staffId]
        );
        
        res.json({ 
            success: true, 
            data: result.rows 
        });
    } catch (error) {
        console.error('Error fetching staff assigned spaces:', error);
        res.status(500).json({ 
            success: false, 
            message: 'Failed to fetch assigned spaces',
            error: error.message
        });
    }
});

// PUT - Assign spaces to a staff member
router.put('/staff/:staffId/assigned-spaces', async (req, res) => {
    const client = await pool.connect();
    
    try {
        const { staffId } = req.params;
        const { space_ids } = req.body;
        
        await client.query('BEGIN');
        
        // First, unassign all current spaces for this staff member
        await client.query(
            'UPDATE test.parkingspace SET exclusive_tenant_id = NULL WHERE exclusive_tenant_id = $1',
            [staffId]
        );
        
        // Then assign new spaces if any
        if (space_ids && space_ids.length > 0) {
            await client.query(
                `UPDATE test.parkingspace 
                 SET exclusive_tenant_id = $1 
                 WHERE space_id = ANY($2::int[])`,
                [staffId, space_ids]
            );
        }
        
        await client.query('COMMIT');
        
        res.json({ 
            success: true, 
            message: `Successfully assigned ${space_ids?.length || 0} spaces` 
        });
    } catch (error) {
        await client.query('ROLLBACK');
        console.error('Error assigning spaces:', error);
        res.status(500).json({ 
            success: false, 
            message: 'Failed to assign spaces',
            error: error.message
        });
    } finally {
        client.release();
    }
});

// ==========================================
// STAFF ZONE ALLOCATION ROUTES
// ==========================================

// GET zone allocations for a staff member
router.get('/staff/:staffId/zone-allocations', async (req, res) => {
    try {
        const { staffId } = req.params;
        
        const result = await pool.query(
            `SELECT za.allocation_id, za.zone_id, za.allocated_spaces, 
                    za.created_at, za.updated_at,
                    pz.name as zone_name
             FROM test.zone_allocation za
             JOIN test.parking_zone pz ON za.zone_id = pz.zone_id
             WHERE za.tenant_id = $1`,
            [staffId]
        );
        
        res.json({ 
            success: true, 
            data: result.rows 
        });
    } catch (error) {
        console.error('Error fetching staff zone allocations:', error);
        res.status(500).json({ 
            success: false, 
            message: 'Failed to fetch zone allocations',
            error: error.message
        });
    }
});

// PUT - Save zone allocations for a staff member
router.put('/staff/:staffId/zone-allocations', async (req, res) => {
    const client = await pool.connect();
    
    try {
        const { staffId } = req.params;
        const { allocations } = req.body;
        
        await client.query('BEGIN');
        
        // Delete existing allocations for this staff member
        await client.query(
            'DELETE FROM test.zone_allocation WHERE tenant_id = $1',
            [staffId]
        );
        
        // Insert new allocations
        for (const allocation of allocations) {
            if (allocation.allocated_spaces > 0) {
                // Get zone_id from zone_name
                const zoneResult = await client.query(
                    'SELECT zone_id FROM test.parking_zone WHERE name = $1',
                    [allocation.zone_name]
                );
                
                if (zoneResult.rows.length > 0) {
                    await client.query(
                        `INSERT INTO test.zone_allocation (tenant_id, zone_id, allocated_spaces, created_at, updated_at)
                         VALUES ($1, $2, $3, NOW(), NOW())`,
                        [staffId, zoneResult.rows[0].zone_id, allocation.allocated_spaces]
                    );
                }
            }
        }
        
        await client.query('COMMIT');
        
        res.json({ 
            success: true, 
            message: 'Zone allocations saved successfully' 
        });
    } catch (error) {
        await client.query('ROLLBACK');
        console.error('Error saving zone allocations:', error);
        res.status(500).json({ 
            success: false, 
            message: 'Failed to save zone allocations',
            error: error.message
        });
    } finally {
        client.release();
    }
});

// GET vehicles for a specific tenant
router.get('/tenants/:tenantId/vehicles', async (req, res) => {
    try {
        const { tenantId } = req.params;
        
        const result = await pool.query(
            `SELECT v.*, vt.type_name as vehicle_type_name
             FROM test.vehicle v
             LEFT JOIN test.vehicle_types vt ON v.type_id = vt.type_id
             WHERE v.tenant_id = $1
             ORDER BY v.vehicle_id DESC`,
            [tenantId]
        );
        
        res.json({ 
            success: true, 
            data: result.rows 
        });
    } catch (error) {
        console.error('Error fetching vehicles:', error);
        res.status(500).json({ 
            success: false, 
            message: 'Failed to fetch vehicles',
            error: error.message
        });
    }
});

// ==========================================
// PARKING SPACES ROUTES
// ==========================================

// GET available parking spaces for staff (only physician spaces)
router.get('/parking-spaces/available', async (req, res) => {
    try {
        // Get spaces that are designated for physicians
        const result = await pool.query(
            `SELECT ps.space_id, ps.space_code, ps.space_type, ps.status, 
                    pl.name as lot_name, pz.name as zone_name
             FROM test.parkingspace ps
             LEFT JOIN test.parkinglot pl ON ps.lot_id = pl.lot_id
             LEFT JOIN test.parking_zone pz ON ps.zone_id = pz.zone_id
             WHERE (ps.exclusive_tenant_id IS NULL OR ps.exclusive_tenant_id = 0)
               AND ps.status = 'Available'
               AND ps.space_type = 'Physician'  -- Only show physician spaces
             ORDER BY pl.name, ps.space_code`
        );
        
        res.json({ 
            success: true, 
            data: result.rows 
        });
    } catch (error) {
        console.error('Error fetching available spaces:', error);
        res.status(500).json({ 
            success: false, 
            message: 'Failed to fetch available spaces',
            error: error.message
        });
    }
});

// GET spaces assigned to a specific tenant
router.get('/tenants/:tenantId/spaces', async (req, res) => {
    try {
        const { tenantId } = req.params;
        
        const result = await pool.query(
            `SELECT ps.space_id, ps.space_code, ps.space_type, ps.status,
                    pl.name as lot_name, pz.name as zone_name
             FROM test.parkingspace ps
             LEFT JOIN test.parkinglot pl ON ps.lot_id = pl.lot_id
             LEFT JOIN test.parking_zone pz ON ps.zone_id = pz.zone_id
             WHERE ps.exclusive_tenant_id = $1
             ORDER BY pl.name, ps.space_code`,
            [tenantId]
        );
        
        res.json({ 
            success: true, 
            data: result.rows 
        });
    } catch (error) {
        console.error('Error fetching assigned spaces:', error);
        res.status(500).json({ 
            success: false, 
            message: 'Failed to fetch assigned spaces',
            error: error.message
        });
    }
});

// PUT - Assign spaces to a tenant
router.put('/tenants/:tenantId/spaces', async (req, res) => {
    const client = await pool.connect();
    
    try {
        const { tenantId } = req.params;
        const { space_ids } = req.body;
        
        await client.query('BEGIN');
        
        // First, unassign all current spaces for this tenant
        await client.query(
            'UPDATE test.parkingspace SET exclusive_tenant_id = NULL WHERE exclusive_tenant_id = $1',
            [tenantId]
        );
        
        // Then assign new spaces if any
        if (space_ids && space_ids.length > 0) {
            await client.query(
                `UPDATE test.parkingspace 
                 SET exclusive_tenant_id = $1 
                 WHERE space_id = ANY($2::int[])`,
                [tenantId, space_ids]
            );
        }
        
        await client.query('COMMIT');
        
        res.json({ 
            success: true, 
            message: `Successfully assigned ${space_ids?.length || 0} spaces` 
        });
    } catch (error) {
        await client.query('ROLLBACK');
        console.error('Error assigning spaces:', error);
        res.status(500).json({ 
            success: false, 
            message: 'Failed to assign spaces',
            error: error.message
        });
    } finally {
        client.release();
    }
});

// ==========================================
// PARKING ZONES ROUTES
// ==========================================

// GET all parking zones with space counts
router.get('/parking-zones', async (req, res) => {
    try {
        const result = await pool.query(
            `SELECT pz.zone_id, pz.name, pz.description, 
                    pl.name as lot_name, pl.lot_id,
                    COUNT(ps.space_id) as space_count
             FROM test.parking_zone pz
             LEFT JOIN test.parkinglot pl ON pz.lot_id = pl.lot_id
             LEFT JOIN test.parkingspace ps ON pz.zone_id = ps.zone_id
             GROUP BY pz.zone_id, pl.name, pl.lot_id
             ORDER BY pl.name, pz.name`
        );
        
        res.json({ 
            success: true, 
            data: result.rows 
        });
    } catch (error) {
        console.error('Error fetching zones:', error);
        res.status(500).json({ 
            success: false, 
            message: 'Failed to fetch zones',
            error: error.message
        });
    }
});

// GET zone allocations for a tenant
router.get('/tenants/:tenantId/zone-allocations', async (req, res) => {
    try {
        const { tenantId } = req.params;
        
        const result = await pool.query(
            `SELECT za.allocation_id, za.zone_id, za.allocated_spaces, 
                    za.created_at, za.updated_at,
                    pz.name as zone_name
             FROM test.zone_allocation za
             JOIN test.parking_zone pz ON za.zone_id = pz.zone_id
             WHERE za.tenant_id = $1`,
            [tenantId]
        );
        
        res.json({ 
            success: true, 
            data: result.rows 
        });
    } catch (error) {
        console.error('Error fetching zone allocations:', error);
        res.status(500).json({ 
            success: false, 
            message: 'Failed to fetch zone allocations',
            error: error.message
        });
    }
});

// PUT - Save zone allocations for a tenant
router.put('/tenants/:tenantId/zone-allocations', async (req, res) => {
    const client = await pool.connect();
    
    try {
        const { tenantId } = req.params;
        const { allocations } = req.body;
        
        await client.query('BEGIN');
        
        // Delete existing allocations for this tenant
        await client.query(
            'DELETE FROM test.zone_allocation WHERE tenant_id = $1',
            [tenantId]
        );
        
        // Insert new allocations
        for (const allocation of allocations) {
            if (allocation.allocated_spaces > 0) {
                // Get zone_id from zone_name
                const zoneResult = await client.query(
                    'SELECT zone_id FROM test.parking_zone WHERE name = $1',
                    [allocation.zone_name]
                );
                
                if (zoneResult.rows.length > 0) {
                    await client.query(
                        `INSERT INTO test.zone_allocation (tenant_id, zone_id, allocated_spaces, created_at, updated_at)
                         VALUES ($1, $2, $3, NOW(), NOW())`,
                        [tenantId, zoneResult.rows[0].zone_id, allocation.allocated_spaces]
                    );
                }
            }
        }
        
        await client.query('COMMIT');
        
        res.json({ 
            success: true, 
            message: 'Zone allocations saved successfully' 
        });
    } catch (error) {
        await client.query('ROLLBACK');
        console.error('Error saving zone allocations:', error);
        res.status(500).json({ 
            success: false, 
            message: 'Failed to save zone allocations',
            error: error.message
        });
    } finally {
        client.release();
    }
});

// ==========================================
// CONTRACTS ROUTES
// ==========================================

// GET all contracts
router.get('/contracts', async (req, res) => {
    try {
        const { search } = req.query;

        let query = `
        SELECT
            c.contract_id,
            c.tenant_id,
            c.start_date,
            c.end_date,
            c.monthly_rate,
            c.max_slots,
            c.status,
            t.name as tenant_name,
            t.tenant_type,
            (c.end_date::date - CURRENT_DATE::date) as days_remaining
        FROM test.tenant_contract c
        LEFT JOIN test.hospital_tenant t
            ON c.tenant_id = t.tenant_id
        WHERE t.tenant_type = 'External_Clinic'
    `;

        const params = [];

        if (search && search.trim()) {
            query += ` AND t.name ILIKE $1`;
            params.push(`%${search}%`);
        }

        query += ` ORDER BY c.end_date ASC`;

        const result = await pool.query(query, params);

        // Update contract status based on end_date
        const updatedContracts = result.rows.map(contract => {
            let computedStatus = contract.status;
            if (contract.status === 'Active') {
                const daysRemaining = contract.days_remaining;
                if (daysRemaining < 0) {
                    computedStatus = 'Expired';
                } else if (daysRemaining <= 30) {
                    computedStatus = 'Expiring';
                }
            }
            return { ...contract, computed_status: computedStatus };
        });

        res.json({
            success: true,
            data: updatedContracts
        });
    } catch (error) {
        console.error('Error fetching contracts:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching contracts',
            error: error.message
        });
    }
});

// CREATE new contract
router.post('/contracts', async (req, res) => {
  try {
    const { 
      tenant_id, start_date, end_date, 
      monthly_rate, max_slots, status = 'Inactive'
    } = req.body;
    
    // Validate required fields
    if (!tenant_id || !start_date || !end_date || !monthly_rate || !max_slots) {
      return res.status(400).json({
        success: false,
        message: 'Missing required fields: tenant_id, start_date, end_date, monthly_rate, max_slots'
      });
    }
    
    // Check if tenant exists and is an External_Clinic
    const tenantExists = await pool.query(
      'SELECT tenant_id, tenant_type, status FROM hospital_tenant WHERE tenant_id = $1',
      [tenant_id]
    );
    
    if (tenantExists.rows.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Tenant not found'
      });
    }
    
    if (tenantExists.rows[0].tenant_type !== 'External_Clinic') {
      return res.status(400).json({
        success: false,
        message: 'Contracts can only be created for External Clinic tenants'
      });
    }
    
    if (tenantExists.rows[0].status !== 'Active') {
      return res.status(400).json({
        success: false,
        message: 'Cannot create contract for inactive tenant'
      });
    }
    
    // Validate dates
    const start = new Date(start_date);
    const end = new Date(end_date);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    if (end <= start) {
      return res.status(400).json({
        success: false,
        message: 'End date must be after start date'
      });
    }
    
    // Calculate the actual status based on dates
    let computedStatus = 'Inactive';
    
    if (start <= today && end >= today) {
      computedStatus = 'Active';
    } else if (start > today) {
      computedStatus = 'Pending';
    }
    
    // Check for overlapping active contracts
    const overlapping = await pool.query(`
      SELECT contract_id FROM tenant_contract 
      WHERE tenant_id = $1 
        AND status = 'Active'
        AND (
          (start_date <= $2 AND end_date >= $2) OR
          (start_date <= $3 AND end_date >= $3) OR
          (start_date >= $2 AND end_date <= $3)
        )
    `, [tenant_id, start_date, end_date]);
    
    if (overlapping.rows.length > 0) {
      return res.status(400).json({
        success: false,
        message: 'Contract overlaps with an existing active contract'
      });
    }
    
    const finalStatus = status !== 'Inactive' ? computedStatus : 'Inactive';
    
    const result = await pool.query(`
      INSERT INTO tenant_contract (
        tenant_id, start_date, end_date, 
        monthly_rate, max_slots, status
      ) VALUES ($1, $2, $3, $4, $5, $6)
      RETURNING *
    `, [tenant_id, start_date, end_date, monthly_rate, max_slots, finalStatus]);
    
    res.status(201).json({
      success: true,
      message: 'Contract created successfully',
      data: result.rows[0]
    });
  } catch (error) {
    console.error('Error creating contract:', error);
    res.status(500).json({
      success: false,
      message: 'Error creating contract',
      error: error.message
    });
  }
});

// UPDATE contract
router.put('/contracts/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { 
      start_date, end_date, monthly_rate, 
      max_slots, status 
    } = req.body;
    
    // Check if contract exists
    const exists = await pool.query(
      'SELECT contract_id, tenant_id FROM tenant_contract WHERE contract_id = $1',
      [id]
    );
    
    if (exists.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Contract not found'
      });
    }
    
    const currentContract = await pool.query(
      'SELECT start_date, end_date FROM tenant_contract WHERE contract_id = $1',
      [id]
    );
    
    const finalStartDate = start_date || currentContract.rows[0].start_date;
    const finalEndDate = end_date || currentContract.rows[0].end_date;
    
    const start = new Date(finalStartDate);
    const end = new Date(finalEndDate);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    if (end <= start) {
      return res.status(400).json({
        success: false,
        message: 'End date must be after start date'
      });
    }
    
    const overlapping = await pool.query(`
      SELECT contract_id FROM tenant_contract 
      WHERE tenant_id = $1 
        AND contract_id != $2
        AND status = 'Active'
        AND (
          (start_date <= $3 AND end_date >= $3) OR
          (start_date <= $4 AND end_date >= $4) OR
          (start_date >= $3 AND end_date <= $4)
        )
    `, [exists.rows[0].tenant_id, id, finalStartDate, finalEndDate]);
    
    if (overlapping.rows.length > 0) {
      return res.status(400).json({
        success: false,
        message: 'Contract overlaps with an existing active contract'
      });
    }
    
    let finalStatus = status;
    if (status === 'Active') {
      if (start <= today && end >= today) {
        finalStatus = 'Active';
      } else if (end < today) {
        finalStatus = 'Expired';
      } else if (start > today) {
        finalStatus = 'Pending';
      }
    }
    
    const result = await pool.query(`
      UPDATE tenant_contract
      SET 
        start_date = COALESCE($1, start_date),
        end_date = COALESCE($2, end_date),
        monthly_rate = COALESCE($3, monthly_rate),
        max_slots = COALESCE($4, max_slots),
        status = COALESCE($5, status)
      WHERE contract_id = $6
      RETURNING *
    `, [start_date, end_date, monthly_rate, max_slots, finalStatus, id]);
    
    res.json({
      success: true,
      message: 'Contract updated successfully',
      data: result.rows[0]
    });
  } catch (error) {
    console.error('Error updating contract:', error);
    res.status(500).json({
      success: false,
      message: 'Error updating contract',
      error: error.message
    });
  }
});

// DELETE contract
router.delete('/contracts/:id', async (req, res) => {
    try {
        const { id } = req.params;

        const result = await pool.query(`
      DELETE FROM tenant_contract 
      WHERE contract_id = $1 
      RETURNING contract_id
    `, [id]);

        if (result.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Contract not found'
            });
        }

        res.json({
            success: true,
            message: 'Contract deleted successfully',
            data: result.rows[0]
        });
    } catch (error) {
        console.error('Error deleting contract:', error);
        res.status(500).json({
            success: false,
            message: 'Error deleting contract',
            error: error.message
        });
    }
});

// ==========================================
// CREATE/UPDATE FOR HOSPITAL TENANT (Staff/Tenant)
// ==========================================

// CREATE new hospital tenant (staff or tenant)
router.post('/', async (req, res) => {
    try {
        const { name, tenant_type, billing_email, status = 'Active' } = req.body;

        // Validate required fields
        if (!name || !tenant_type) {
            return res.status(400).json({
                success: false,
                message: 'Name and tenant_type are required'
            });
        }

        // Validate tenant_type
        const validTypes = ['Internal_Department', 'External_Clinic'];
        if (!validTypes.includes(tenant_type)) {
            return res.status(400).json({
                success: false,
                message: 'tenant_type must be either Internal_Department or External_Clinic'
            });
        }

        // Validate status
        const validStatus = ['Active', 'Suspended', 'Inactive'];
        if (status && !validStatus.includes(status)) {
            return res.status(400).json({
                success: false,
                message: 'Status must be Active, Suspended, or Inactive'
            });
        }

        // Check if email exists (if provided)
        if (billing_email) {
            const existing = await pool.query(
                'SELECT tenant_id FROM hospital_tenant WHERE billing_email = $1',
                [billing_email]
            );

            if (existing.rows.length > 0) {
                return res.status(400).json({
                    success: false,
                    message: 'Tenant with this email already exists'
                });
            }
        }

        const result = await pool.query(`
      INSERT INTO hospital_tenant (name, tenant_type, billing_email, status)
      VALUES ($1, $2, $3, $4)
      RETURNING *
    `, [name, tenant_type, billing_email, status]);

        res.status(201).json({
            success: true,
            message: `${tenant_type === 'Internal_Department' ? 'Staff member' : 'Tenant'} created successfully`,
            data: result.rows[0]
        });
    } catch (error) {
        console.error('Error creating hospital tenant:', error);
        res.status(500).json({
            success: false,
            message: 'Error creating hospital tenant',
            error: error.message
        });
    }
});

// UPDATE hospital tenant
router.put('/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const { name, tenant_type, billing_email, status } = req.body;

        // Check if tenant exists
        const exists = await pool.query(
            'SELECT tenant_id FROM hospital_tenant WHERE tenant_id = $1',
            [id]
        );

        if (exists.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Hospital tenant not found'
            });
        }

        // Validate tenant_type if provided
        if (tenant_type) {
            const validTypes = ['Internal_Department', 'External_Clinic'];
            if (!validTypes.includes(tenant_type)) {
                return res.status(400).json({
                    success: false,
                    message: 'tenant_type must be either Internal_Department or External_Clinic'
                });
            }
        }

        // Validate status if provided
        if (status) {
            const validStatus = ['Active', 'Suspended', 'Inactive'];
            if (!validStatus.includes(status)) {
                return res.status(400).json({
                    success: false,
                    message: 'Status must be Active, Suspended, or Inactive'
                });
            }
        }

        // Check email conflict if email is being updated
        if (billing_email) {
            const emailCheck = await pool.query(
                'SELECT tenant_id FROM hospital_tenant WHERE billing_email = $1 AND tenant_id != $2',
                [billing_email, id]
            );

            if (emailCheck.rows.length > 0) {
                return res.status(400).json({
                    success: false,
                    message: 'Email already in use by another tenant'
                });
            }
        }

        const result = await pool.query(`
      UPDATE hospital_tenant
      SET 
        name = COALESCE($1, name),
        tenant_type = COALESCE($2, tenant_type),
        billing_email = COALESCE($3, billing_email),
        status = COALESCE($4, status)
      WHERE tenant_id = $5
      RETURNING *
    `, [name, tenant_type, billing_email, status, id]);

        res.json({
            success: true,
            message: `${result.rows[0].tenant_type === 'Internal_Department' ? 'Staff member' : 'Tenant'} updated successfully`,
            data: result.rows[0]
        });
    } catch (error) {
        console.error('Error updating hospital tenant:', error);
        res.status(500).json({
            success: false,
            message: 'Error updating hospital tenant',
            error: error.message
        });
    }
});

// ==========================================
// STATS ROUTE
// ==========================================

// GET summary statistics
router.get('/stats', async (req, res) => {
    try {
        const stats = await pool.query(`
      SELECT
        (SELECT COUNT(*) FROM hospital_tenant WHERE tenant_type = 'Internal_Department' AND status = 'Active') as active_staff,
        (SELECT COUNT(*) FROM hospital_tenant WHERE tenant_type = 'External_Clinic' AND status = 'Active') as active_tenants,
        (SELECT COUNT(*) FROM hospital_tenant WHERE tenant_type = 'Internal_Department' AND status = 'Active') as verified_staff,
        (SELECT COUNT(*) FROM tenant_contract WHERE status = 'Active') as active_contracts,
        COALESCE((SELECT SUM(monthly_rate) FROM tenant_contract WHERE status = 'Active'), 0) as total_monthly_revenue,
        (SELECT COUNT(*) FROM tenant_contract WHERE end_date <= CURRENT_DATE + INTERVAL '30 days' AND status = 'Active') as expiring_soon
    `);

        res.json({
            success: true,
            data: stats.rows[0]
        });
    } catch (error) {
        console.error('Error fetching stats:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching statistics',
            error: error.message
        });
    }
});

export default router;