import express from 'express';
import pool from '../db.js';

const router = express.Router();

router.get('/stats', async (req, res) => {
  try {
    // 1. Get KPI data from the new PostgreSQL View in the test schema
    const statsResult = await pool.query('SELECT * FROM test.vw_dashboard_stats');
    
    // 2. Get the Total Capacity from the test.parkinglot table
    const capacityResult = await pool.query('SELECT SUM(capacity) as total FROM test.parkinglot');
    
    const row = statsResult.rows[0];

    // Format the data to ensure numbers are sent correctly
    const dashboardData = {
      total_revenue: parseFloat(row?.total_revenue || 0),
      active_parked_vehicles: parseInt(row?.active_parked_vehicles || 0),
      available_slots: parseInt(row?.available_slots || 0),
      occupancy_rate: parseFloat(row?.occupancy_rate || 0),
      total_spaces: parseInt(capacityResult.rows[0]?.total || 0)
    };

    res.json(dashboardData);
  } catch (err) {
    console.error("Dashboard DB Error:", err.message);
    res.status(500).json({ error: "Internal Server Error" });
  }
});

router.get('/occupancy', async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM test.vw_lot_occupancy_summary');
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/space-types', async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM test.vw_space_type_distribution');
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;