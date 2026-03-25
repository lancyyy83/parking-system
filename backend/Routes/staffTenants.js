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
<<<<<<< HEAD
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

        if (end <= start) {
            return res.status(400).json({
                success: false,
                message: 'End date must be after start date'
            });
        }

        // Check for overlapping active contracts
        const overlapping = await pool.query(`
=======
  try {
    const { 
      tenant_id, start_date, end_date, 
      monthly_rate, max_slots, status = 'Inactive' // Change default to 'Inactive'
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
    
    // If dates are valid and within range, set to Active
    if (start <= today && end >= today) {
      computedStatus = 'Active';
    } else if (start > today) {
      computedStatus = 'Pending'; // Optional: Add 'Pending' status for future contracts
    }
    
    // Check for overlapping active contracts
    const overlapping = await pool.query(`
>>>>>>> 58d6be7c72c1ca459ba03aff4a739d6483aa2814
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
    
    // Use the computed status instead of the user-provided status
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
    
    // Get the current contract data to use for date validation
    const currentContract = await pool.query(
      'SELECT start_date, end_date FROM tenant_contract WHERE contract_id = $1',
      [id]
    );
    
    const finalStartDate = start_date || currentContract.rows[0].start_date;
    const finalEndDate = end_date || currentContract.rows[0].end_date;
    
    // Validate dates if both are provided or using existing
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
    
    // Check for overlapping contracts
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
    
    // Calculate the actual status based on dates if status is being set to Active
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