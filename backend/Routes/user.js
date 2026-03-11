import express from "express";
import pool from "../db.js";
import bcrypt from 'bcrypt';
import { body, validationResult } from 'express-validator';


const router = express.Router();


const userValidationRules = [
    body('email').isEmail().withMessage('Valid email is required'),
    body('name').notEmpty().withMessage('Name is required'),
    body('user_type').isIn(['Admin', 'Cashier']).withMessage('User type must be Admin or Cashier'),
    body('password').optional().isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
    body('status').optional().isIn(['Active', 'Inactive']).withMessage('Status must be Active or Inactive')
];




router.get('/', async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT
                user_id,
                email,
                name,
                phone,
                user_type,
                status
            FROM public."User"
            ORDER BY user_id DESC
        `);
       
        res.json({
            success: true,
            data: result.rows
        });
    } catch (error) {
        console.error('Error fetching users:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching users',
            error: error.message
        });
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
                user_id,
                email,
                name,
                phone,
                user_type,
                status
            FROM public."User"
            WHERE user_id = $1
        `, [id]);
       
        if (result.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }
       
        res.json({
            success: true,
            data: result.rows[0]
        });
    } catch (error) {
        console.error('Error fetching user:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching user',
            error: error.message
        });
    }
});


// ==========================================
// CREATE NEW USER
// ==========================================
router.post('/', userValidationRules, async (req, res) => {
    try {
        // Check for validation errors
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            console.log('Validation errors:', errors.array());
            return res.status(400).json({
                success: false,
                errors: errors.array()
            });
        }


        const { email, name, phone, user_type, password, status = 'Active' } = req.body;
       
        // Log received data (excluding password)
        console.log('Creating user with data:', { email, name, phone, user_type, status });


        // Check if user already exists
        const existingUser = await pool.query(
            'SELECT user_id FROM public."User" WHERE email = $1',
            [email]
        );


        if (existingUser.rows.length > 0) {
            return res.status(400).json({
                success: false,
                message: 'User with this email already exists'
            });
        }


        // Hash password
        const saltRounds = 10;
        const password_hash = await bcrypt.hash(password, saltRounds);


        // Insert new user
        const result = await pool.query(`
            INSERT INTO public."User" (
                email,
                name,
                phone,
                user_type,
                status,
                password_hash
            ) VALUES ($1, $2, $3, $4, $5, $6)
            RETURNING
                user_id,
                email,
                name,
                phone,
                user_type,
                status
        `, [email, name, phone || null, user_type, status, password_hash]);


        console.log('User created successfully:', result.rows[0]);


        res.status(201).json({
            success: true,
            message: 'User created successfully',
            data: result.rows[0]
        });


    } catch (error) {
        // Log the full error details
        console.error('=== ERROR CREATING USER ===');
        console.error('Error name:', error.name);
        console.error('Error message:', error.message);
        console.error('Error stack:', error.stack);
        console.error('Error code:', error.code);
        console.error('Error detail:', error.detail);
       
        res.status(500).json({
            success: false,
            message: 'Error creating user',
            error: error.message,
            details: error.detail || null
        });
    }
});


// ==========================================
// UPDATE USER
// ==========================================
router.put('/:id', userValidationRules, async (req, res) => {
    try {
        // Check for validation errors
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({
                success: false,
                errors: errors.array()
            });
        }


        const { id } = req.params;
        const { email, name, phone, user_type, status, password } = req.body;


        // Check if user exists
        const userExists = await pool.query(
            'SELECT user_id FROM public."User" WHERE user_id = $1',
            [id]
        );


        if (userExists.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }


        // Check if email is taken by another user
        const emailCheck = await pool.query(
            'SELECT user_id FROM public."User" WHERE email = $1 AND user_id != $2',
            [email, id]
        );


        if (emailCheck.rows.length > 0) {
            return res.status(400).json({
                success: false,
                message: 'Email is already in use by another user'
            });
        }


        let query;
        let params;


        if (password) {
            // Update with new password
            const password_hash = await bcrypt.hash(password, 10);
            query = `
                UPDATE public."User"
                SET email = $1,
                    name = $2,
                    phone = $3,
                    user_type = $4,
                    status = $5,
                    password_hash = $6
                WHERE user_id = $7
                RETURNING
                    user_id,
                    email,
                    name,
                    phone,
                    user_type,
                    status
            `;
            params = [email, name, phone || null, user_type, status, password_hash, id];
        } else {
            // Update without password
            query = `
                UPDATE public."User"
                SET email = $1,
                    name = $2,
                    phone = $3,
                    user_type = $4,
                    status = $5
                WHERE user_id = $6
                RETURNING
                    user_id,
                    email,
                    name,
                    phone,
                    user_type,
                    status
            `;
            params = [email, name, phone || null, user_type, status, id];
        }


        const result = await pool.query(query, params);


        res.json({
            success: true,
            message: 'User updated successfully',
            data: result.rows[0]
        });


    } catch (error) {
        console.error('Error updating user:', error);
        res.status(500).json({
            success: false,
            message: 'Error updating user',
            error: error.message
        });
    }
});


// ==========================================
// DELETE USER
// ==========================================
router.delete('/:id', async (req, res) => {
    try {
        const { id } = req.params;


        // Check if user exists
        const userExists = await pool.query(
            'SELECT user_id FROM public."User" WHERE user_id = $1',
            [id]
        );


        if (userExists.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }


        // Delete user
        await pool.query(
            'DELETE FROM public."User" WHERE user_id = $1',
            [id]
        );


        res.json({
            success: true,
            message: 'User deleted successfully'
        });


    } catch (error) {
        console.error('Error deleting user:', error);
        res.status(500).json({
            success: false,
            message: 'Error deleting user',
            error: error.message
        });
    }
});


// ==========================================
// BULK IMPORT USERS
// ==========================================
router.post('/bulk-import', async (req, res) => {
    try {
        const { users } = req.body;


        if (!Array.isArray(users) || users.length === 0) {
            return res.status(400).json({
                success: false,
                message: 'Please provide an array of users'
            });
        }


        const results = [];
        const errors = [];


        for (const user of users) {
            try {
                const { email, name, phone, user_type, password, status = 'Active' } = user;


                // Validate required fields
                if (!email || !name || !user_type || !password) {
                    errors.push({ email, error: 'Missing required fields' });
                    continue;
                }


                // Check if user exists
                const existing = await pool.query(
                    'SELECT user_id FROM public."User" WHERE email = $1',
                    [email]
                );


                if (existing.rows.length > 0) {
                    errors.push({ email, error: 'User already exists' });
                    continue;
                }


                // Hash password
                const password_hash = await bcrypt.hash(password, 10);


                // Insert user
                const result = await pool.query(`
                    INSERT INTO public."User" (
                        email, name, phone, user_type, status, password_hash
                    ) VALUES ($1, $2, $3, $4, $5, $6)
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
            data: {
                successful: results,
                failed: errors
            }
        });


    } catch (error) {
        console.error('Error bulk importing users:', error);
        res.status(500).json({
            success: false,
            message: 'Error bulk importing users',
            error: error.message
        });
    }
});


// ==========================================
// TOGGLE USER STATUS
// ==========================================
router.patch('/:id/toggle-status', async (req, res) => {
    try {
        const { id } = req.params;


        const result = await pool.query(`
            UPDATE public."User"
            SET status = CASE
                WHEN status = 'Active' THEN 'Inactive'
                ELSE 'Active'
            END
            WHERE user_id = $1
            RETURNING user_id, status
        `, [id]);


        if (result.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }


        res.json({
            success: true,
            message: `User status changed to ${result.rows[0].status}`,
            data: result.rows[0]
        });


    } catch (error) {
        console.error('Error toggling user status:', error);
        res.status(500).json({
            success: false,
            message: 'Error toggling user status',
            error: error.message
        });
    }
});


// ==========================================
// LOGIN (Authentication)
// ==========================================
router.post('/login', [
    body('email').isEmail().withMessage('Valid email is required'),
    body('password').notEmpty().withMessage('Password is required')
], async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({
                success: false,
                errors: errors.array()
            });
        }


        const { email, password } = req.body;


        // Get user with password hash
        const result = await pool.query(`
            SELECT
                user_id,
                email,
                name,
                phone,
                user_type,
                status,
                password_hash
            FROM public."User"
            WHERE email = $1 AND status = 'Active'
        `, [email]);


        if (result.rows.length === 0) {
            return res.status(401).json({
                success: false,
                message: 'Invalid credentials or inactive account'
            });
        }


        const user = result.rows[0];


        // Compare password
        const validPassword = await bcrypt.compare(password, user.password_hash);
       
        if (!validPassword) {
            return res.status(401).json({
                success: false,
                message: 'Invalid credentials'
            });
        }


        // Remove password_hash from response
        delete user.password_hash;


        // Generate JWT token (you'll need to install jsonwebtoken)
        // import jwt from 'jsonwebtoken';
        // const token = jwt.sign(
        //   { userId: user.user_id, userType: user.user_type },
        //   process.env.JWT_SECRET,
        //   { expiresIn: '24h' }
        // );


        res.json({
            success: true,
            message: 'Login successful',
            data: {
                user
                // token: token
            }
        });


    } catch (error) {
        console.error('Error during login:', error);
        res.status(500).json({
            success: false,
            message: 'Error during login',
            error: error.message
        });
    }
});


export default router;







