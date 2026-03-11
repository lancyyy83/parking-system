import express from "express";
import pool from "../db.js";


const router = express.Router();

//API Health Check
router.get("/health", (req, res) => {
  res.json({ status: "OK", message: "Reports API is healthy" });
});

router.get('/', async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT * FROM vw_reports_analytics
    `);

    res.json(result.rows);

  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to fetch reports' });
  }
});

router.get("/daily-revenue", async (req, res) => {
  const result = await pool.query(`
    SELECT
    DATE(paid_at) AS day,
    SUM(amount_paid) AS revenue
    FROM payments
    WHERE paid_at >= CURRENT_DATE - INTERVAL '6 days'
    GROUP BY day
    ORDER BY day
  `);

  res.json(result.rows);
});

router.get("/payment-methods", async (req, res) => {
  const result = await pool.query(`
    SELECT
    payment_method,
    COUNT(*) AS total_transactions,
    SUM(amount_paid) AS revenue
    FROM payments
    GROUP BY payment_method
    ORDER BY revenue DESC
  `);

  res.json(result.rows);
});

router.get("/peak-hours", async (req, res) => {
  const result = await pool.query(`
    SELECT
    EXTRACT(HOUR FROM entry_time) AS hour,
    COUNT(*) AS sessions
    FROM checkins
    GROUP BY hour
    ORDER BY hour
  `);

  res.json(result.rows);
});


export default router;