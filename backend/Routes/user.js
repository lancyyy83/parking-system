import express from "express";
import pool from "../db.js";
import bcrypt from 'bcrypt';
import { body, validationResult } from 'express-validator';
import { authenticateToken } from "./authmiddleware.js";

const router = express.Router();

// UPDATED: Replaced user_type with role_id, removed phone.
const userValidationRules = [
    body('email').isEmail().withMessage('Valid email is required'),
    body('name').notEmpty().withMessage('Name is required'),
    body('role_id').isInt().withMessage('Role ID must be a valid integer'),
    body('tenant_id').optional({ nullable: true }).isInt().withMessage('Tenant ID must be a valid integer'),
    body('password').optional().isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
    body('status').optional().isIn(['Active', 'Inactive']).withMessage('Status must be Active or Inactive')
];

// ==========================================
// GET ALL USERS
// ==========================================
router.get('/', async (req, res) => {
    try {
        // ENHANCEMENT: JOIN with role and hospital_tenant so the frontend gets the names, not just IDs
        const result = await pool.query(`
            SELECT 
                u.user_id, u.email, u.name, u.status,
                u.role_id, r.role_name,
                u.tenant_id, t.name AS tenant_name
            FROM "User" u
            LEFT JOIN role r ON u.role_id = r.role_id
            LEFT JOIN hospital_tenant t ON u.tenant_id = t.tenant_id
            ORDER BY u.user_id DESC
        `);
        res.json({ success: true, data: result.rows });
    } catch (error) {
        console.error('Error fetching users:', error);
        res.status(500).json({ success: false, message: 'Error fetching users', error: error.message });
    }
});

// ==========================================
// GET USER BY ID
// ==========================================
router.get('/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const result = await pool.query(`
            SELECT 
                u.user_id, u.email, u.name, u.status,
                u.role_id, r.role_name,
                u.tenant_id, t.name AS tenant_name
            FROM "User" u
            LEFT JOIN role r ON u.role_id = r.role_id
            LEFT JOIN hospital_tenant t ON u.tenant_id = t.tenant_id
            WHERE u.user_id = $1
        `, [id]);
        
        if (result.rows.length === 0) {
            return res.status(404).json({ success: false, message: 'User not found' });
        }
        res.json({ success: true, data: result.rows[0] });
    } catch (error) {
        console.error('Error fetching user:', error);
        res.status(500).json({ success: false, message: 'Error fetching user', error: error.message });
    }
});

// ==========================================
// CREATE NEW USER (Audited)
// ==========================================
router.post('/', authenticateToken, userValidationRules, async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ success: false, errors: errors.array() });
        }

        const { email, name, role_id, tenant_id, password, status = 'Active' } = req.body;

        const existingUser = await pool.query('SELECT user_id FROM "User" WHERE email = $1', [email]);
        if (existingUser.rows.length > 0) {
            return res.status(400).json({ success: false, message: 'User with this email already exists' });
        }

        const saltRounds = 10;
        const password_hash = await bcrypt.hash(password, saltRounds);

        const result = await pool.query(`
            INSERT INTO "User" (email, name, role_id, tenant_id, status, password_hash) 
            VALUES ($1, $2, $3, $4, $5, $6)
            RETURNING user_id, email, name, role_id, tenant_id, status
        `, [email, name, role_id, tenant_id || null, status, password_hash]);

        res.status(201).json({ success: true, message: 'User created successfully', data: result.rows[0] });
    } catch (error) {
        console.error('Error creating user:', error);
        res.status(500).json({ success: false, message: 'Error creating user', error: error.message });
    }
});

// ==========================================
// UPDATE USER (Audited)
// ==========================================
router.put('/:id', authenticateToken, userValidationRules, async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ success: false, errors: errors.array() });
        }

        const { id } = req.params;
        const { email, name, role_id, tenant_id, status, password } = req.body;

        const userExists = await pool.query('SELECT user_id FROM "User" WHERE user_id = $1', [id]);
        if (userExists.rows.length === 0) {
            return res.status(404).json({ success: false, message: 'User not found' });
        }

        const emailCheck = await pool.query('SELECT user_id FROM "User" WHERE email = $1 AND user_id != $2', [email, id]);
        if (emailCheck.rows.length > 0) {
            return res.status(400).json({ success: false, message: 'Email is already in use' });
        }

        let query, params;

        if (password) {
            const password_hash = await bcrypt.hash(password, 10);
            query = `
                UPDATE "User"
                SET email = $1, name = $2, role_id = $3, tenant_id = $4, status = $5, password_hash = $6
                WHERE user_id = $7
                RETURNING user_id, email, name, role_id, tenant_id, status
            `;
            params = [email, name, role_id, tenant_id || null, status, password_hash, id];
        } else {
            query = `
                UPDATE "User"
                SET email = $1, name = $2, role_id = $3, tenant_id = $4, status = $5
                WHERE user_id = $6
                RETURNING user_id, email, name, role_id, tenant_id, status
            `;
            params = [email, name, role_id, tenant_id || null, status, id];
        }

        const result = await pool.query(query, params);
        res.json({ success: true, message: 'User updated successfully', data: result.rows[0] });
    } catch (error) {
        console.error('Error updating user:', error);
        res.status(500).json({ success: false, message: 'Error updating user', error: error.message });
    }
});

// ==========================================
// DELETE USER (Audited)
// ==========================================
router.delete('/:id', authenticateToken, async (req, res) => {
    try {
        const { id } = req.params;
        const userExists = await pool.query('SELECT user_id FROM "User" WHERE user_id = $1', [id]);

        if (userExists.rows.length === 0) {
            return res.status(404).json({ success: false, message: 'User not found' });
        }

        await pool.query('DELETE FROM "User" WHERE user_id = $1', [id]);
        res.json({ success: true, message: 'User deleted successfully' });
    } catch (error) {
        console.error('Error deleting user:', error);
        res.status(500).json({ success: false, message: 'Error deleting user', error: error.message });
    }
});

// ==========================================
// TOGGLE USER STATUS (Audited)
// ==========================================
router.patch('/:id/toggle-status', authenticateToken, async (req, res) => {
    try {
        const { id } = req.params;
        const result = await pool.query(`
            UPDATE "User"
            SET status = CASE WHEN status = 'Active' THEN 'Inactive' ELSE 'Active' END
            WHERE user_id = $1
            RETURNING user_id, status
        `, [id]);

        if (result.rows.length === 0) {
            return res.status(404).json({ success: false, message: 'User not found' });
        }

        res.json({ success: true, message: `User status changed to ${result.rows[0].status}`, data: result.rows[0] });
    } catch (error) {
        console.error('Error toggling user status:', error);
        res.status(500).json({ success: false, message: 'Error toggling user status', error: error.message });
    }
});

export default router;