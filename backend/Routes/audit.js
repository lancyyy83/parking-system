import express from 'express';
import pool from '../db.js';
import { authenticateToken } from "./authmiddleware.js"; 

const router = express.Router();

// GET all audit logs for the front-end (Now Secured! 🔒)
router.get('/logs', authenticateToken, async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT 
                a.audit_id,
                a.table_name,
                a.operation,
                a.record_id,
                a.old_data,
                a.new_data,
                a.changed_by,
                a.changed_at,
                u.name AS user_name,      -- 👉 Grab the User's Name
                r.role_name AS user_role  -- 👉 Grab the User's Role Name
            FROM test.audit_trail a
            LEFT JOIN test."User" u ON a.changed_by = u.user_id
            LEFT JOIN test.role r ON u.role_id = r.role_id
            ORDER BY a.changed_at DESC 
            LIMIT 200
         `);

        res.json(result.rows);

    } catch (error){
        console.error('Error fetching audit logs:', error);
        res.status(500).json({ error: 'Failed to fetch system audit logs' });
    }
});

// Example of your Rates Update Route
router.put('/rates/:id', authenticateToken, async (req, res) => {
    const client = await pool.connect();
    try {
        await client.query('BEGIN');

        // 👉 Safely set the local transaction variable using set_config
        // The "true" argument means it only lasts for THIS transaction (like SET LOCAL)
        await client.query(
            `SELECT set_config('app.current_user_id', $1::text, true)`, 
            [req.user.user_id]
        );

        // Run your normal update query...
        await client.query(`
            UPDATE test.rates 
            SET base_rate = $1, hourly_rate = $2 
            WHERE rate_id = $3
        `, [req.body.base_rate, req.body.hourly_rate, req.params.id]);

        await client.query('COMMIT');
        res.json({ success: true });
    } catch (err) {
        await client.query('ROLLBACK');
        res.status(500).json({ error: err.message });
    } finally {
        client.release();
    }
});

export default router;