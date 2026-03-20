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

// GET ALL SPACES WITH ZONE NAMES (This is the magic query that joins spaces with zones to get the zone name for each space)
router.get('/spaces', authenticateToken, async (req, res) => {
  try {
    const query = `
      SELECT 
        s.space_id, 
        s.space_code, 
        s.space_type, 
        s.status, 
        s.lot_id, 
        z.name AS zone_name,  -- THIS IS THE MAGIC LINE
        z.color_code
      FROM test.parkingspace s
      LEFT JOIN test.parking_zone z ON s.zone_id = z.zone_id
      ORDER BY s.space_code ASC;
    `;
    const result = await pool.query(query);
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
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

// SAVE SLOT POSITIONS
router.post('/spaces/layout', authenticateToken, async (req, res) => {
  const { layouts } = req.body; // Array of { space_id, pos_x, pos_y }
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    for (const item of layouts) {
      await client.query(
        'UPDATE test.parkingspace SET pos_x = $1, pos_y = $2 WHERE space_id = $3',
        [item.pos_x, item.pos_y, item.space_id]
      );
    }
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