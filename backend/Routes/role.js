import express from 'express';
import pool from '../db.js';
import { authenticateToken } from './authmiddleware.js'; // Adjust path if needed

const router = express.Router();

// ==========================================
// GET ALL ROLES
// ==========================================
router.get('/', authenticateToken, async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT role_id, role_name, permissions
            FROM test.role
            ORDER BY role_id ASC
        `);
        res.json({ success: true, data: result.rows });
    } catch (error) {
        console.error('Error fetching roles:', error);
        res.status(500).json({ success: false, message: 'Server error fetching roles' });
    }
});

// ==========================================
// CREATE NEW ROLE (Audited)
// ==========================================
router.post('/', authenticateToken, async (req, res) => {
    const { role_name, permissions = [] } = req.body;

    if (!role_name) {
        return res.status(400).json({ success: false, message: 'Role name is required' });
    }

    try {
        const result = await pool.query(`
            INSERT INTO test.role (role_name, permissions)
            VALUES ($1, $2::jsonb)
            RETURNING role_id, role_name, permissions
        `, [role_name, JSON.stringify(permissions)]);

        res.status(201).json({ success: true, message: 'Role created', data: result.rows[0] });
    } catch (error) {
        // Handle unique constraint violation (Role name already exists)
        if (error.code === '23505') {
            return res.status(400).json({ success: false, message: 'A role with this name already exists.' });
        }
        console.error('Error creating role:', error);
        res.status(500).json({ success: false, message: 'Server error creating role' });
    }
});

// ==========================================
// UPDATE ROLE OR PERMISSIONS (Audited)
// ==========================================
router.put('/:id', authenticateToken, async (req, res) => {
    const { id } = req.params;
    const { role_name, permissions } = req.body;

    try {
        // We use COALESCE so we can update JUST the name, or JUST the permissions, or both at the same time
        const result = await pool.query(`
            UPDATE test.role
            SET 
                role_name = COALESCE($1, role_name),
                permissions = COALESCE($2::jsonb, permissions)
            WHERE role_id = $3
            RETURNING role_id, role_name, permissions
        `, [
            role_name || null, 
            permissions ? JSON.stringify(permissions) : null, 
            id
        ]);

        if (result.rows.length === 0) {
            return res.status(404).json({ success: false, message: 'Role not found' });
        }

        res.json({ success: true, message: 'Role updated successfully', data: result.rows[0] });
    } catch (error) {
        if (error.code === '23505') {
            return res.status(400).json({ success: false, message: 'A role with this name already exists.' });
        }
        console.error('Error updating role:', error);
        res.status(500).json({ success: false, message: 'Server error updating role' });
    }
});

// ==========================================
// DELETE ROLE (Audited)
// ==========================================
router.delete('/:id', authenticateToken, async (req, res) => {
    const { id } = req.params;

    try {
        // SAFETY CHECK: Prevent deleting a role if users are still assigned to it
        // This prevents nasty 500 Foreign Key Constraint errors
        const usersWithRole = await pool.query(`SELECT 1 FROM test."User" WHERE role_id = $1 LIMIT 1`, [id]);
        
        if (usersWithRole.rows.length > 0) {
            return res.status(400).json({ 
                success: false, 
                message: 'Cannot delete this role because it is currently assigned to one or more users.' 
            });
        }

        const result = await pool.query('DELETE FROM test.role WHERE role_id = $1 RETURNING role_id', [id]);

        if (result.rows.length === 0) {
            return res.status(404).json({ success: false, message: 'Role not found' });
        }

        res.json({ success: true, message: 'Role deleted successfully' });
    } catch (error) {
        console.error('Error deleting role:', error);
        res.status(500).json({ success: false, message: 'Server error deleting role' });
    }
});

export default router;