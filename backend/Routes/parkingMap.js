import express from 'express';
import pool from '../db.js';
import { authenticateToken } from "./authmiddleware.js"; 
import { withAuditTransaction } from "./dbHelper.js"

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

// GET ALL SPACES WITH ZONE NAMES & VEHICLE DATA (Occupied or Reserved)
router.get('/spaces', authenticateToken, async (req, res) => {
  try {
    const query = `
      SELECT 
        s.space_id, 
        s.space_code, 
        s.space_type, 
        s.lot_id, 
        s.dedicated_vehicle_type_id,
        
        -- 👉 NEW: Grab the Tenant ID and Tenant Name for the UI
        s.exclusive_tenant_id,
        t.name AS tenant_name,
        
        z.name AS zone_name,
        z.color_code,
        
        -- 👉 DYNAMIC STATUS: Instantly accurate
        CASE 
          WHEN ps.session_id IS NOT NULL THEN 'Occupied'
          WHEN r.reservation_id IS NOT NULL THEN 'Reserved'
          ELSE 'Available'
        END AS status,
        
        COALESCE(v_session.plate_number, v_res.plate_number) AS plate_number,
        COALESCE(v_session.brand, v_res.brand) AS brand,
        COALESCE(v_session.model, v_res.model) AS model,
        COALESCE(ps.entry_time, r.start_at) AS time_log,
        r.end_at AS end_time 
        
      FROM test.parkingspace s
      
      -- 👉 NEW: Join the tenant table to get the name of the assigned clinic/staff
      LEFT JOIN test.hospital_tenant t ON s.exclusive_tenant_id = t.tenant_id
      
      LEFT JOIN test.parking_zone z ON s.zone_id = z.zone_id
      
      -- Join the active session (For Occupied spaces)
      LEFT JOIN test.parking_session ps ON s.current_session_id = ps.session_id
      LEFT JOIN test.vehicle v_session ON ps.vehicle_id = v_session.vehicle_id
      
      -- Join directly on space_id! No more middleman.
      LEFT JOIN test.reservation r ON s.space_id = r.space_id
        AND r.status = 'Active' 
        AND r.start_at <= NOW() + INTERVAL '4 hours'
        AND r.end_at >= NOW()
      
      -- Join the vehicle for that SPECIFIC valid reservation
      LEFT JOIN test.vehicle v_res ON r.vehicle_id = v_res.vehicle_id
      
      ORDER BY s.space_code ASC;
    `;
    
    const result = await pool.query(query);
    res.json(result.rows);
  } catch (err) {
    console.error("Fetch Spaces Error:", err.message);
    res.status(500).json({ error: err.message });
  }
});

// GET ACTIVE SESSIONS (Who is currently parked)
router.get('/active-sessions', authenticateToken, async (req, res) => {
  try {
    const result = await pool.query(`
        SELECT 
          s.space_id, 
          s.space_code, 
          s.space_type, 
          s.status, 
          s.lot_id, 
          s.dedicated_vehicle_type_id,
          z.name AS zone_name,
          z.color_code,
          v.plate_number,    -- THIS IS WHAT THE MODAL NEEDS
          v.brand,           -- THIS IS WHAT THE MODAL NEEDS
          v.model,           -- THIS IS WHAT THE MODAL NEEDS
          ps.entry_time      -- THIS IS WHAT THE MODAL NEEDS
        FROM test.parkingspace s
        LEFT JOIN test.parking_zone z ON s.zone_id = z.zone_id
        -- Join the active session for this specific space
        LEFT JOIN test.parking_session ps ON s.space_id = ps.space_id AND ps.exit_time IS NULL
        -- Join the vehicle attached to that session
        LEFT JOIN test.vehicle v ON ps.vehicle_id = v.vehicle_id
        ORDER BY s.space_code ASC;
    `);
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch active sessions' });
  }
});

// SAVE SLOT POSITIONS
router.post('/spaces/layout', authenticateToken, async (req, res) => {
  await withAuditTransaction(req, res, async (client) => {
    
    const { layouts } = req.body; // Array of { space_id, pos_x, pos_y }
    
    // 👉 NO BEGIN, NO TRY/CATCH, NO COMMIT! The wrapper does it all.
    // Just run your loop and update the database:
    for (const item of layouts) {
      await client.query(
        'UPDATE test.parkingspace SET pos_x = $1, pos_y = $2 WHERE space_id = $3',
        [item.pos_x, item.pos_y, item.space_id]
      );
    }
    
    // 👉 Just send success. The wrapper will automatically COMMIT right after this.
    res.json({ success: true });
    
  });
});

export default router;