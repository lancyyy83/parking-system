import express from 'express';
import pool from '../db.js';
import { authenticateToken } from "./authmiddleware.js"; 
import { withAuditTransaction } from "./dbHelper.js";

const router = express.Router();

// 1. NEW: Check if vehicle is already parked
router.get('/active-status', authenticateToken, async (req, res) => {
  const { plate } = req.query;
  if (!plate) return res.json({ isParked: false });

  try {
    const result = await pool.query(`
      SELECT ps.space_code 
      FROM test.parkingspace ps
      JOIN test.parking_session sess ON ps.current_session_id = sess.session_id
      JOIN test.vehicle v ON sess.vehicle_id = v.vehicle_id
      WHERE v.plate_number = $1 AND ps.status = 'Occupied'
      LIMIT 1
    `, [plate.toUpperCase()]);

    if (result.rows.length > 0) {
      return res.json({ isParked: true, spaceCode: result.rows[0].space_code });
    }
    
    return res.json({ isParked: false });
  } catch (err) {
    console.error("Active Status Check Error:", err.message);
    res.status(500).json({ error: 'Failed to check active status' });
  }
});

// 2. SEARCH VEHICLES
router.get('/vehicles', authenticateToken, async (req, res) => {
  const { plate } = req.query;
  try {
    const result = await pool.query(`
      SELECT v.*, vt.type_name as vehicle_type 
      FROM test.vehicle v
      JOIN test.vehicle_types vt ON v.type_id = vt.type_id
      WHERE v.plate_number = $1
    `, [plate?.toUpperCase()]);
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: 'Vehicle search failed' });
  }
});

// 3. MANUAL CHECK-IN (With Strict Gatekeepers)
router.post('/event', authenticateToken, async (req, res) => {
  await withAuditTransaction(req, res, async (client) => {
      const { vehicle, space_id, reservation_id } = req.body; 
      let active_reservation_id = reservation_id; 
      
      try {
        await client.query('BEGIN');

        // 👉 GATEKEEPER 1: Is the car already parked inside?
        const checkActive = await client.query(`
          SELECT ps.space_code 
          FROM test.parkingspace ps
          JOIN test.parking_session sess ON ps.current_session_id = sess.session_id
          JOIN test.vehicle v ON sess.vehicle_id = v.vehicle_id
          WHERE v.plate_number = $1 AND ps.status = 'Occupied'
          LIMIT 1
        `, [vehicle.plate_number.toUpperCase()]);

        if (checkActive.rows.length > 0) {
          await client.query('ROLLBACK');
          return res.status(400).json({ 
            error: `Vehicle ${vehicle.plate_number} is already checked in at bay ${checkActive.rows[0].space_code}.` 
          });
        }

        // 👉 GATEKEEPER 2: STRICT RESERVATION TIME LOCK (For incoming vehicle)
        const reservationCheck = await client.query(`
          SELECT r.reservation_id, r.start_at 
          FROM test.reservation r
          JOIN test.vehicle v ON r.vehicle_id = v.vehicle_id
          WHERE v.plate_number = $1 
          AND r.status = 'Active' 
          AND r.start_at <= NOW() + INTERVAL '30 minutes'
          ORDER BY r.start_at ASC LIMIT 1
        `, [vehicle.plate_number.toUpperCase()]);

        if (reservationCheck.rows.length > 0) {
          const startTime = new Date(reservationCheck.rows[0].start_at);
          const now = new Date();
          const bufferTime = new Date(startTime.getTime() - 30 * 60000); 

          if (now < bufferTime) {
            await client.query('ROLLBACK');
            return res.status(400).json({ 
              error: `Reservation lock active. Entry is only allowed starting at ${bufferTime.toLocaleTimeString([], {hour: '2-digit', minute: '2-digit'})}.` 
            });
          }
          
          if (!active_reservation_id) {
              active_reservation_id = reservationCheck.rows[0].reservation_id;
          }
        }

        // 👉 GATEKEEPER 3: STRICT TENANT/STAFF EXCLUSIVITY & REPERCUSSIONS
        const spaceCheck = await client.query(`
          SELECT exclusive_tenant_id, space_code 
          FROM test.parkingspace 
          WHERE space_id = $1
        `, [space_id]);

        if (spaceCheck.rows.length > 0 && spaceCheck.rows[0].exclusive_tenant_id) {
          const exclusiveTenantId = spaceCheck.rows[0].exclusive_tenant_id;
          
          const vehicleCheck = await client.query(`
            SELECT v.tenant_id, t.status as tenant_status, c.status as contract_status, t.tenant_type
            FROM test.vehicle v
            LEFT JOIN test.hospital_tenant t ON v.tenant_id = t.tenant_id
            LEFT JOIN test.tenant_contract c ON t.tenant_id = c.tenant_id AND c.status = 'Active'
            WHERE v.plate_number = $1
          `, [vehicle.plate_number.toUpperCase()]);

          if (vehicleCheck.rows.length === 0 || vehicleCheck.rows[0].tenant_id !== exclusiveTenantId) {
            await client.query('ROLLBACK');
            return res.status(403).json({ 
              error: `Access Denied! Bay ${spaceCheck.rows[0].space_code} is exclusively assigned to a specific Clinic or Staff department.` 
            });
          }

          const { tenant_status, contract_status, tenant_type } = vehicleCheck.rows[0];
          
          if (tenant_status === 'Suspended') {
            await client.query('ROLLBACK');
            return res.status(403).json({ error: "ACCESS DENIED: This account has been suspended due to non-payment or violations." });
          }

          if (tenant_type === 'External_Clinic' && contract_status !== 'Active') {
            await client.query('ROLLBACK');
            return res.status(403).json({ error: "ACCESS DENIED: This clinic's parking contract has expired or is missing." });
          }
        }

        // 👉 NEW GATEKEEPER 4: ANTI-THEFT GUARD (Is this space reserved by someone else?)
        const spaceTheftCheck = await client.query(`
          SELECT v.plate_number, COALESCE(t.name, 'Another User') as owner_name, r.start_at
          FROM test.reservation r
          JOIN test.vehicle v ON r.vehicle_id = v.vehicle_id
          LEFT JOIN test.hospital_tenant t ON v.tenant_id = t.tenant_id
          WHERE r.space_id = $1 
          AND r.status = 'Active'
          -- Only block if the reservation is CURRENTLY happening or starting in 30 mins
          AND NOW() >= (r.start_at - INTERVAL '30 minutes')
          AND NOW() <= r.end_at
        `, [space_id]);

        if (spaceTheftCheck.rows.length > 0) {
          const reservedPlate = spaceTheftCheck.rows[0].plate_number;
          if (reservedPlate !== vehicle.plate_number.toUpperCase()) {
            await client.query('ROLLBACK');
            return res.status(403).json({ 
              error: `ACCESS DENIED: This bay is actively reserved for ${spaceTheftCheck.rows[0].owner_name} (Plate: ${reservedPlate}) until ${new Date(spaceTheftCheck.rows[0].end_at).toLocaleTimeString()}.` 
            });
          }
        }
        // 👈 END GATEKEEPERS

        // 1. Resolve Vehicle Type ID
        const typeRes = await client.query(
          'SELECT type_id FROM test.vehicle_types WHERE LOWER(type_name) = LOWER($1)', 
          [vehicle.vehicle_type || 'Car']
        );
        const typeId = typeRes.rows[0]?.type_id || 1;

        // 2. UPSERT Vehicle
        const vehicleUpsert = await client.query(`
          INSERT INTO test.vehicle (plate_number, type_id, brand, model, color)
          VALUES ($1, $2, $3, $4, $5)
          ON CONFLICT (plate_number) 
          DO UPDATE SET 
            brand = COALESCE(EXCLUDED.brand, test.vehicle.brand),
            model = COALESCE(EXCLUDED.model, test.vehicle.model),
            color = COALESCE(EXCLUDED.color, test.vehicle.color)
          RETURNING vehicle_id
        `, [vehicle.plate_number.toUpperCase(), typeId, vehicle.brand, vehicle.model, vehicle.color]);

        const vehicle_id = vehicleUpsert.rows[0].vehicle_id;

        // 3. Create Session
        const session = await client.query(
          'INSERT INTO test.parking_session (vehicle_id, space_id, entry_time) VALUES ($1, $2, NOW()) RETURNING session_id', 
          [vehicle_id, space_id]
        );
        const session_id = session.rows[0].session_id;
        
        // 4. Update Space Status
        await client.query(
          `UPDATE test.parkingspace 
          SET status = 'Occupied', 
              current_session_id = $1, 
              upcoming_reservation_id = NULL 
          WHERE space_id = $2`, 
          [session_id, space_id]
        );

        // 5. IF RESERVATION EXISTS: Mark it as Completed
        if (active_reservation_id) {
          await client.query(
            "UPDATE test.reservation SET status = 'Completed' WHERE reservation_id = $1",
            [active_reservation_id]
          );
        }

        await client.query('COMMIT');
        res.status(201).json({ success: true, session_id });
      } catch (err) {
        await client.query('ROLLBACK');
        console.error("Check-in Error:", err.message);
        res.status(500).json({ error: err.message });
      }
 });
});

// 4. GET ALL VEHICLE TYPES
router.get('/vehicle-types', authenticateToken, async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT type_id, type_name AS name 
      FROM test.vehicle_types 
      ORDER BY type_id ASC
    `);
    
    res.json(result.rows);
  } catch (err) {
    console.error("Error fetching vehicle types:", err.message);
    res.status(500).json({ error: 'Failed to fetch vehicle types' });
  }
});

export default router;