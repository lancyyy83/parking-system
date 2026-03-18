import express from "express";
import pool from "../db.js";

const router = express.Router();

/**
 * Helper: Generates SQL filter and parameters based on date range
 * @param {string} columnName - The DB column to filter (e.g., 'paid_at')
 * @param {string} start - YYYY-MM-DD
 * @param {string} end - YYYY-MM-DD
 */
const getDateFilter = (columnName, start, end) => {
    if (start && end) {
        return {
            sql: `AND ${columnName}::date >= $1 AND ${columnName}::date <= $2`,
            params: [start, end]
        };
    }
    // Default: Show last 30 days if no filter is applied
    return {
        sql: `AND ${columnName} >= CURRENT_DATE - INTERVAL '30 days'`,
        params: []
    };
};

// 1. Overview Analytics (KPI Cards)
router.get('/', async (req, res) => {
    const { start, end } = req.query;
    const filter = getDateFilter('paid_at', start, end); // Filtering the view's source data conceptually
    try {
        // Note: For a View, you might need to apply the filter inside a subquery 
        // or filter the view results if it contains a date column.
        const result = await pool.query(`SELECT * FROM vw_reports_analytics`);
        res.json(result.rows);
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch reports' });
    }
});

// 2. Daily Revenue (Bar Chart)
router.get("/daily-revenue", async (req, res) => {
    const { start, end } = req.query;
    const filter = getDateFilter('paid_at', start, end);

    try {
        const result = await pool.query(`
            SELECT 
                DATE(paid_at) AS day, 
                SUM(amount_paid) AS revenue
            FROM payments
            WHERE 1=1 ${filter.sql}
            GROUP BY day 
            ORDER BY day
        `, filter.params);
        res.json(result.rows);
    } catch (error) {
        res.status(500).json([]);
    }
});

// 3. Payment Methods (Pie Chart)
router.get("/payment-methods", async (req, res) => {
    const { start, end } = req.query;
    const filter = getDateFilter('paid_at', start, end);

    try {
        const result = await pool.query(`
            SELECT 
                CASE 
                    WHEN UPPER(payment_method) = 'CASH' THEN 'Cash'
                    WHEN UPPER(payment_method) = 'GCASH' THEN 'GCash'
                    WHEN UPPER(payment_method) = 'PAYMAYA' THEN 'PayMaya'
                    ELSE payment_method 
                END AS payment_method,
                COUNT(*) AS total_transactions,
                SUM(amount_paid) AS revenue
            FROM payments
            WHERE 1=1 ${filter.sql}
            GROUP BY 1
            ORDER BY total_transactions DESC
        `, filter.params);
        res.json(result.rows);
    } catch (error) {
        res.status(500).json([]);
    }
});

// 4. Peak Hours (Line Chart)
router.get("/peak-hours", async (req, res) => {
    const { start, end } = req.query;
    const filter = getDateFilter('occurred_at', start, end);

    try {
        const result = await pool.query(`
            SELECT 
                EXTRACT(HOUR FROM occurred_at)::int AS hour, 
                COUNT(*) AS sessions
            FROM checkinevent
            WHERE event_type ILIKE 'exit' ${filter.sql}
            GROUP BY hour
            ORDER BY hour
        `, filter.params);
        res.json(result.rows || []);
    } catch (error) {
        res.status(500).json([]);
    }
});

export default router;