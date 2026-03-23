import express from "express";
import pool from "../db.js";

const router = express.Router();

const getDateFilter = (columnName, start, end) => {
    if (start && end) {
        return {
            sql: `AND ${columnName}::date >= $1 AND ${columnName}::date <= $2`,
            params: [start, end]
        };
    }
    return {
        sql: `AND ${columnName} >= CURRENT_DATE - INTERVAL '30 days'`,
        params: []
    };
};

// 1. Overview KPI Analytics
router.get('/', async (req, res) => {
    const { start, end } = req.query;
    const filter = getDateFilter('paid_at', start, end);
    try {
        const result = await pool.query(`
            SELECT 
                COALESCE(SUM(amount_paid), 0) as revenue,
                COUNT(payment_id) as total_visits,
                AVG(EXTRACT(EPOCH FROM (p.paid_at - s.entry_time))/60)::int as avg_duration_mins
            FROM test.payments p
            JOIN test.parking_session s ON p.session_id = s.session_id
            WHERE 1=1 ${filter.sql}
        `, filter.params);
        
        // Fetch vehicle type breakdown for the pie chart inside this same call
        const typeResult = await pool.query(`
            SELECT vt.type_name as vehicle_type, COUNT(s.session_id) as total_visits
            FROM test.parking_session s
            JOIN test.vehicle v ON s.vehicle_id = v.vehicle_id
            JOIN test.vehicle_types vt ON v.type_id = vt.type_id
            GROUP BY vt.type_name
        `);

        // Merge results: Overview data + Vehicle stats
        const response = result.rows.map(row => ({
            ...row,
            vehicle_stats: typeResult.rows
        }));

        res.json(response);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Failed to fetch reports' });
    }
});

// 2. Daily Revenue
router.get("/daily-revenue", async (req, res) => {
    const { start, end } = req.query;
    const filter = getDateFilter('paid_at', start, end);
    try {
        const result = await pool.query(`
            SELECT 
                DATE(paid_at) AS day, 
                SUM(amount_paid) AS revenue
            FROM test.payments
            WHERE 1=1 ${filter.sql}
            GROUP BY day ORDER BY day
        `, filter.params);
        res.json(result.rows);
    } catch (error) {
        res.status(500).json([]);
    }
});

// 3. Peak Hours (Traffic Density)
router.get("/peak-hours", async (req, res) => {
    const { start, end } = req.query;
    const filter = getDateFilter('entry_time', start, end);
    try {
        const result = await pool.query(`
            SELECT 
                EXTRACT(HOUR FROM entry_time)::int AS hour, 
                COUNT(*) AS sessions
            FROM test.parking_session
            WHERE 1=1 ${filter.sql}
            GROUP BY hour ORDER BY hour
        `, filter.params);
        res.json(result.rows);
    } catch (error) {
        res.status(500).json([]);
    }
});

// 4. Payment Methods
router.get("/payment-methods", async (req, res) => {
    const { start, end } = req.query;
    const filter = getDateFilter('paid_at', start, end);
    try {
        const result = await pool.query(`
            SELECT 
                payment_method,
                COUNT(*) AS total_transactions
            FROM test.payments
            WHERE 1=1 ${filter.sql}
            GROUP BY payment_method
        `, filter.params);
        res.json(result.rows);
    } catch (error) {
        res.status(500).json([]);
    }
});

export default router;