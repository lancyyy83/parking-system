import express from 'express';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import pool from '../db.js';
import dotenv from 'dotenv';

dotenv.config();

const router = express.Router();

const accessPolicy = {
    roles: {
        Admin: {
            label: 'Admin',
            routes: ['/dashboard', '/check-in', '/check-out', '/parking-map', '/rates', '/history', '/reports', '/settings'],
            actions: {
                users: { canCreate: true, canEdit: true, canDeactivate: true },
                transactions: { canView: true, canProcess: true },
                reports: { canGenerate: true },
            },
        },
        Cashier: {
            label: 'Cashier',
            // Cashiers only get the core operational routes
            routes: ['/dashboard', '/check-in', '/check-out', '/parking-map'], 
            actions: {
                users: { canCreate: false, canEdit: false, canDeactivate: false },
                transactions: { canView: true, canProcess: true },
                reports: { canGenerate: false },
            },
        },
    },
};

router.get('/access-policy', (req, res) => {
    res.json(accessPolicy);
});

router.post('/login', async (req, res) => {
    try {
        const { email, password } = req.body;
        const userResult = await pool.query('SELECT * FROM public."User" WHERE email = $1', [email]);
        
        if (userResult.rows.length === 0) {
            return res.status(401).json({ message: "Invalid email or password" });
        }

        const user = userResult.rows[0];
        const validPassword = await bcrypt.compare(password, user.password_hash);
        
        if (!validPassword) {
            return res.status(401).json({ message: "Invalid email or password" });
        }

        if (user.status !== 'Active') {
            return res.status(403).json({ message: "Account is disabled" });
        }

        // Generate JWT - Strictly 8 Hours
        const token = jwt.sign(
            { id: user.user_id, role: user.user_type, name: user.name },
            process.env.JWT_SECRET,
            { expiresIn: "8h" } 
        );

        res.json({
            message: "Login successful",
            token: token,
            user: {
                id: user.user_id,
                name: user.name,
                role: user.user_type
            }
        });

    } catch (error) {
        console.error("Login Error:", error.message);
        res.status(500).json({ message: "Server error during login" });
    }
});

export default router;