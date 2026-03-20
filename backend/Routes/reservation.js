import express from 'express';
import pool from '../db.js';
import { authenticateToken } from './authmiddleware.js';

const router = express.Router();

// HELPER: Force all queries in this file to use the 'test' schema
router.use(async (req, res, next) => {
  try {
    await pool.query('SET search_path TO test, public');
    next();
  } catch (err) {
    next(err);
  }
});

/**
 * 1. BULK RESERVATION SYSTEM (Used by ParkingMap.tsx)
 * Handles both Single (One-time) and Series (Monthly/Weekly) bookings.
 */
router.post('/bulk', authenticateToken, async (req, res) => {
  const { 
    dates, lot_id, space_id, space_code, plate_number, vehicle_type, 
    name, series_id, brand, model, color, notes, booking_type 
  } = req.body;

  if (!dates || !Array.isArray(dates) || dates.length === 0) {
    return res.status(400).json({ error: 'An array of dates is required' });
  }
  if (!plate_number) return res.status(400).json({ error: 'Plate number is required' });

  const client = await pool.connect();
  const currentUserId = req.user?.id;
  
  try {
    await client.query('BEGIN');

    // 1. Resolve Space ID and Lot ID
    let resolvedSpaceId = space_id;
    let resolvedLotId = lot_id;

    if (space_code && !resolvedSpaceId) {
      const sRes = await client.query(
        `SELECT space_id, lot_id FROM parkingspace WHERE space_code = $1 LIMIT 1`, 
        [space_code]
      );
      if (sRes.rows.length === 0) throw new Error(`Parking space ${space_code} not found.`);
      resolvedSpaceId = sRes.rows[0].space_id;
      resolvedLotId = resolvedLotId || sRes.rows[0].lot_id;
    }

    if (!resolvedLotId) throw new Error('Lot ID could not be resolved. Check slot configuration.');

    // 2. Resolve Vehicle Type ID (Enterprise Schema Link)
    const tRes = await client.query('SELECT type_id FROM vehicle_types WHERE LOWER(type_name) = LOWER($1)', [vehicle_type || 'Car']);
    const typeId = tRes.rows[0]?.type_id || 1; // Fallback to 1 (Car) if missing

    // 3. Find or Create Vehicle
    let vehicle_id;
    const vCheck = await client.query(`SELECT vehicle_id FROM vehicle WHERE plate_number = $1 LIMIT 1`, [plate_number]);
    
    if (vCheck.rows.length > 0) {
      vehicle_id = vCheck.rows[0].vehicle_id;
      await client.query(
        `UPDATE vehicle SET brand = COALESCE($1, brand), model = COALESCE($2, model), color = COALESCE($3, color) WHERE vehicle_id = $4`,
        [brand || null, model || null, color || null, vehicle_id]
      );
    } else {
      const vIns = await client.query(
        `INSERT INTO vehicle (plate_number, type_id, brand, model, color) VALUES ($1, $2, $3, $4, $5) RETURNING vehicle_id`,
        [plate_number, typeId, brand || null, model || null, color || null]
      );
      vehicle_id = vIns.rows[0].vehicle_id;
    }

    // 4. Create Parent Series (If applicable)
    if (series_id) {
      // Assuming you have a reservation_series table. If not, you can safely remove this block.
      const seriesStart = new Date(dates[0].start_at);
      const seriesEnd = new Date(dates[dates.length - 1].end_at);
      await client.query(`
        INSERT INTO reservation_series (series_id, user_id, plan_type, start_date, end_date)
        VALUES ($1, $2, $3, $4, $5) ON CONFLICT (series_id) DO NOTHING
      `, [series_id, currentUserId || null, booking_type === 'monthly' ? 'Monthly' : 'One-time', seriesStart, seriesEnd]);
    }

    // 5. Insert Dates (Relying on Postgres GIST to catch overlaps!)
    let results = 0;
    for (const slot of dates) {
      await client.query(`
        INSERT INTO reservation (space_id, vehicle_id, user_id, start_at, end_at, driver_name, notes, status)
        VALUES ($1, $2, $3, $4, $5, $6, $7, 'Active')
      `, [resolvedSpaceId, vehicle_id, currentUserId || null, slot.start_at, slot.end_at, name, notes]);
      results++;
    }

    // 6. If any reservation starts TODAY, mark the physical space as Reserved
    const now = new Date();
    const todayRes = dates.find(d => {
      const start = new Date(d.start_at);
      return start.toDateString() === now.toDateString() && start <= now;
    });

    if (todayRes) {
      await client.query('UPDATE parkingspace SET status = $1 WHERE space_id = $2 AND status = \'Available\'', ['Reserved', resolvedSpaceId]);
    }

    await client.query('COMMIT');
    res.status(201).json({ success: true, count: results });

  } catch (err) {
    await client.query('ROLLBACK');
    console.error("Bulk Reservation Error:", err.message);
    
    // Catch the specific Postgres "GIST Exclude" violation for double-booking
    if (err.code === '23P01') {
      return res.status(400).json({ error: 'Time conflict! This space is already booked during one of your selected times.' });
    }
    res.status(500).json({ error: err.message });
  } finally {
    client.release();
  }
});

/**
 * 2. GET ALL RESERVATIONS (Used to populate the Parking Map)
 */
router.get('/', authenticateToken, async (req, res) => {
  try {
    const query = `
      SELECT 
        r.reservation_id, r.space_id, ps.space_code, r.start_at, r.end_at, 
        r.status, r.notes as schedule, r.driver_name as name,
        v.plate_number, vt.type_name AS "vehicleType", v.brand, v.model, v.color
      FROM reservation r 
      LEFT JOIN parkingspace ps ON ps.space_id = r.space_id
      JOIN vehicle v ON r.vehicle_id = v.vehicle_id 
      JOIN vehicle_types vt ON v.type_id = vt.type_id
      WHERE r.status = 'Active'
      ORDER BY r.start_at DESC LIMIT 200
    `;
    const result = await pool.query(query);
    res.json(result.rows);
  } catch (err) { 
    res.status(500).json({ error: 'Database error', details: err.message }); 
  }
});

/**
 * 3. GET BY PLATE (Auto-fills the CheckIn page when LPR scans a plate)
 */
router.get('/by-plate', authenticateToken, async (req, res) => {
  const { plate } = req.query;
  if (!plate) return res.status(400).json({ error: 'plate query parameter is required' });

  try {
    // Only fetch active reservations for TODAY
    const result = await pool.query(`
      SELECT 
        r.reservation_id, r.space_id, ps.space_code, r.start_at, r.end_at, 
        r.status, r.notes as schedule, r.driver_name as name,
        v.plate_number, vt.type_name AS vehicle_type, v.brand, v.model, v.color
      FROM reservation r 
      LEFT JOIN parkingspace ps ON ps.space_id = r.space_id
      JOIN vehicle v ON r.vehicle_id = v.vehicle_id 
      JOIN vehicle_types vt ON v.type_id = vt.type_id
      WHERE v.plate_number ILIKE $1 
        AND r.status = 'Active'
        AND r.start_at::date = CURRENT_DATE
      ORDER BY r.start_at ASC LIMIT 1
    `, [`%${plate.trim()}%`]);
    
    return res.json({ reservation: result.rows[0] ?? null });
  } catch (err) { 
    return res.status(500).json({ error: 'Database error', details: err.message }); 
  }
});

/**
 * 4. CANCEL RESERVATION
 */
router.patch('/:id/cancel', authenticateToken, async (req, res) => {
  const { id } = req.params;
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    // 1. Mark reservation as cancelled
    const resCheck = await client.query(`
      UPDATE reservation SET status = 'Cancelled' 
      WHERE reservation_id = $1 AND status = 'Active' RETURNING space_id
    `, [id]);
    
    if (resCheck.rows.length === 0) throw new Error('Active reservation not found');
    const spaceId = resCheck.rows[0].space_id;

    // 2. Free up the parking space (ONLY if it was physically marked as Reserved)
    // We do not want to set it to 'Available' if a car is currently 'Occupied' inside it!
    await client.query(`
      UPDATE parkingspace SET status = 'Available' 
      WHERE space_id = $1 AND status = 'Reserved'
    `, [spaceId]);

    await client.query('COMMIT');
    res.json({ success: true, message: 'Reservation cancelled successfully' });
  } catch (err) {
    await client.query('ROLLBACK');
    res.status(400).json({ error: err.message });
  } finally {
    client.release();
  }
});

export default router;