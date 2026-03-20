import express from 'express';
import pool from '../db.js';
import { authenticateToken } from "./authmiddleware.js"; 

const router = express.Router();

// GET ALL LOTS
router.get('/parkinglots', authenticateToken, async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT pl.*, ht.name as tenant_name
      FROM test.parkinglot pl
      LEFT JOIN test.hospital_tenant ht ON pl.exclusive_tenant_id = ht.tenant_id
      ORDER BY pl.lot_id ASC
    `);
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch lots' });
  }
});

// GET ALL ZONES
router.get('/zones', authenticateToken, async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM test.parking_zone ORDER BY lot_id ASC, name ASC');
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch zones' });
  }
});

// GET ALL SPACES
router.get('/spaces', authenticateToken, async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM test.parkingspace ORDER BY space_code ASC');
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch spaces' });
  }
});

// GET ACTIVE SESSIONS (Who is currently parked)
router.get('/active-sessions', authenticateToken, async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT 
        ps.session_id, 
        ps.entry_time AS "entryTime", 
        v.plate_number AS "plateNumber", 
        v.brand, 
        v.model, 
        v.color,
        s.space_code AS slot,
        u.name AS checked_in_by,
        vt.type_name AS "vehicleType"
      FROM test.parking_session ps
      JOIN test.vehicle v ON ps.vehicle_id = v.vehicle_id
      JOIN test.parkingspace s ON ps.space_id = s.space_id
      JOIN test.vehicle_types vt ON v.type_id = vt.type_id
      LEFT JOIN test."User" u ON ps.operator_id = u.user_id
      WHERE ps.exit_time IS NULL
      ORDER BY ps.entry_time DESC
    `);
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch active sessions' });
  }
});

export default router;