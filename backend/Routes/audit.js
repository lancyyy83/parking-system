import express from 'express';
import pool from '../db.js';

const router = express.Router();

// GET all audit logs for the front-end
router.get('/logs', async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT 
                audit_id,
                table_name,
                operation,
                record_id,
                old_data,
                new_data,
                changed_by,
                changed_at
            FROM test.audit_trail 
            ORDER BY changed_at DESC 
            LIMIT 200
         `);

        res.json(result.rows);

    } catch (error){
        console.error('Error fetching audit logs:', error);
        res.status(500).json({ error: 'Failed to fetch system audit logs' });
    }
});

export default router;