import express from "express";
import pool from "../db.js";
import bcrypt from 'bcrypt';
import { body, validationResult } from 'express-validator';
import { authenticateToken } from '../authmiddleware.js'; 

const router = express.Router();

const userValidationRules = [
    body('email').isEmail().withMessage('Valid email is required'),
    body('name').notEmpty().withMessage('Name is required'),
    body('user_type').isIn(['Admin', 'Cashier']).withMessage('User type must be Admin or Cashier'),
    body('password').optional().isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
    body('status').optional().isIn(['Active', 'Inactive']).withMessage('Status must be Active or Inactive')
];

// ==========================================
// GET ALL USERS
// ==========================================
router.get('/', async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT user_id, email, name, phone, user_type, status
            FROM public."User"
            ORDER BY user_id DESC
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
            SELECT user_id, email, name, phone, user_type, status
            FROM public."User"
            WHERE user_id = $1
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

        const { email, name, phone, user_type, password, status = 'Active' } = req.body;

        const existingUser = await pool.query('SELECT user_id FROM public."User" WHERE email = $1', [email]);
        if (existingUser.rows.length > 0) {
            return res.status(400).json({ success: false, message: 'User with this email already exists' });
        }

        const saltRounds = 10;
        const password_hash = await bcrypt.hash(password, saltRounds);

        const result = await pool.query(`
            INSERT INTO public."User" (email, name, phone, user_type, status, password_hash) 
            VALUES ($1, $2, $3, $4, $5, $6)
            RETURNING user_id, email, name, phone, user_type, status
        `, [email, name, phone || null, user_type, status, password_hash]);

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
        const { email, name, phone, user_type, status, password } = req.body;

        const userExists = await pool.query('SELECT user_id FROM public."User" WHERE user_id = $1', [id]);
        if (userExists.rows.length === 0) {
            return res.status(404).json({ success: false, message: 'User not found' });
        }

        const emailCheck = await pool.query('SELECT user_id FROM public."User" WHERE email = $1 AND user_id != $2', [email, id]);
        if (emailCheck.rows.length > 0) {
            return res.status(400).json({ success: false, message: 'Email is already in use' });
        }

        let query, params;

        if (password) {
            const password_hash = await bcrypt.hash(password, 10);
            query = `
                UPDATE public."User"
                SET email = $1, name = $2, phone = $3, user_type = $4, status = $5, password_hash = $6
                WHERE user_id = $7
                RETURNING user_id, email, name, phone, user_type, status
            `;
            params = [email, name, phone || null, user_type, status, password_hash, id];
        } else {
            query = `
                UPDATE public."User"
                SET email = $1, name = $2, phone = $3, user_type = $4, status = $5
                WHERE user_id = $6
                RETURNING user_id, email, name, phone, user_type, status
            `;
            params = [email, name, phone || null, user_type, status, id];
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
        const userExists = await pool.query('SELECT user_id FROM public."User" WHERE user_id = $1', [id]);

        if (userExists.rows.length === 0) {
            return res.status(404).json({ success: false, message: 'User not found' });
        }

        await pool.query('DELETE FROM public."User" WHERE user_id = $1', [id]);
        res.json({ success: true, message: 'User deleted successfully' });
    } catch (error) {
        console.error('Error deleting user:', error);
        res.status(500).json({ success: false, message: 'Error deleting user', error: error.message });
    }
});

// ==========================================
// BULK IMPORT USERS (Audited)
// ==========================================
router.post('/bulk-import', authenticateToken, async (req, res) => {
    try {
        const { users } = req.body;
        if (!Array.isArray(users) || users.length === 0) {
            return res.status(400).json({ success: false, message: 'Please provide an array of users' });
        }

        const results = [];
        const errors = [];

        for (const user of users) {
            try {
                const { email, name, phone, user_type, password, status = 'Active' } = user;
                if (!email || !name || !user_type || !password) {
                    errors.push({ email, error: 'Missing required fields' });
                    continue;
                }

                const existing = await pool.query('SELECT user_id FROM public."User" WHERE email = $1', [email]);
                if (existing.rows.length > 0) {
                    errors.push({ email, error: 'User already exists' });
                    continue;
                }

                const password_hash = await bcrypt.hash(password, 10);
                const result = await pool.query(`
                    INSERT INTO public."User" (email, name, phone, user_type, status, password_hash) 
                    VALUES ($1, $2, $3, $4, $5, $6)
                    RETURNING user_id, email, name
                `, [email, name, phone || null, user_type, status, password_hash]);

                results.push(result.rows[0]);
            } catch (err) {
                errors.push({ email: user.email, error: err.message });
            }
        }

        res.status(201).json({
            success: true,
            message: `Successfully imported ${results.length} users`,
            data: { successful: results, failed: errors }
        });
    } catch (error) {
        console.error('Error bulk importing users:', error);
        res.status(500).json({ success: false, message: 'Error bulk importing users', error: error.message });
    }
});

// ==========================================
// TOGGLE USER STATUS (Audited)
// ==========================================
router.patch('/:id/toggle-status', authenticateToken, async (req, res) => {
    try {
        const { id } = req.params;
        const result = await pool.query(`
            UPDATE public."User"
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