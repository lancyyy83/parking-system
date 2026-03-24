import express from 'express';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import pool from '../db.js';
import dotenv from 'dotenv';

dotenv.config();

const router = express.Router();

// I have updated this static policy to match your new Hospital Dummy Data roles.
// NOTE: Your frontend can eventually transition to using the dynamic 'permissions' array we are sending in the JWT!
const accessPolicy = {
    roles: {
        SystemAdmin: {
            label: 'System Admin',
            routes: ['/dashboard', '/check-in', '/check-out', '/parking-map', '/rates', '/history', '/reports', '/settings', '/validations'],
            actions: {
                users: { canCreate: true, canEdit: true, canDeactivate: true },
                transactions: { canView: true, canProcess: true },
                reports: { canGenerate: true },
                validations: { canApply: true }
            },
        },
        Cashier: {
            label: 'Cashier',
            routes: ['/dashboard', '/check-in', '/check-out', '/parking-map'], 
            actions: {
                users: { canCreate: false, canEdit: false, canDeactivate: false },
                transactions: { canView: true, canProcess: true },
                reports: { canGenerate: false },
                validations: { canApply: false }
            },
        },
        FrontDeskNurse: {
            label: 'Front Desk Nurse',
            routes: ['/dashboard', '/parking-map', '/validations'], 
            actions: {
                users: { canCreate: false, canEdit: false, canDeactivate: false },
                transactions: { canView: false, canProcess: false },
                reports: { canGenerate: false },
                validations: { canApply: true } // Nurses can waive fees!
            },
        }
    },
};

router.get('/access-policy', (req, res) => {
    res.json(accessPolicy);
});

router.post('/login', async (req, res) => {
    try {
        const { email, password } = req.body;
        
        // UPGRADE 1: We use JOIN to get the user's role_name and permissions array
        const query = `
            SELECT u.*, r.role_name, r.permissions 
            FROM test."User" u
            JOIN test.role r ON u.role_id = r.role_id
            WHERE u.email = $1
        `;
        // Reminder: pool is already pointed to the 'test' schema via db.js!
        const userResult = await pool.query(query, [email]);
        
        if (userResult.rows.length === 0) {
            // Note: Use generic error messages for security (don't reveal if email exists)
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

        // UPGRADE 2: Inject the new Hospital architecture data into the JWT token
        const token = jwt.sign(
            { 
                id: user.user_id, 
                role: user.role_name,           // E.g., 'FrontDeskNurse'
                permissions: user.permissions,  // E.g., ["view_map", "apply_validation"]
                tenant_id: user.tenant_id,      // E.g., 2 (Renal Care LLC) or NULL (Main Hospital)
                name: user.name 
            },
            process.env.JWT_SECRET,
            { expiresIn: "8h" } 
        );

        // UPGRADE 3: Send it all back to the React frontend
        res.json({
            message: "Login successful",
            token: token,
            user: {
                id: user.user_id,
                name: user.name,
                role: user.role_name,
                permissions: user.permissions,
                tenant_id: user.tenant_id
            }
        });

    } catch (error) {
        console.error("Login Error:", error.message);
        res.status(500).json({ message: "Server error during login" });
    }
});

export default router;