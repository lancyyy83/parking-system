import express from 'express'
import pool from '../db.js'
import { authenticateToken } from './authmiddleware.js'

const router = express.Router()

// Create a Single Reservation
router.post('/', authenticateToken, async (req, res) => {
  const body = req.body || {}
  const {
    lot_id, space_code, space_id: body_space_id, start_at, end_at, status, name, 
    plate_number, vehicle_type, brand, model, color, notes, user_id, 
    series_id, booking_type // Added these
  } = body

  // Validation
  if (!space_code && (body_space_id == null || lot_id == null)) {
    return res.status(400).json({ error: 'Either space_code or both space_id and lot_id are required' })
  }
  if (!start_at || !end_at) return res.status(400).json({ error: 'Missing required fields: start_at, end_at' })
  if (!plate_number) return res.status(400).json({ error: 'Plate number is required' })

  const startDate = new Date(start_at)
  const endDate = new Date(end_at)
  
  if (Number.isNaN(startDate.getTime()) || Number.isNaN(endDate.getTime())) return res.status(400).json({ error: 'Invalid start_at or end_at timestamp' })
  if (endDate <= startDate) return res.status(400).json({ error: 'end_at must be after start_at' })

  const currentUserId = req.user?.user_id || req.user?.id;
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    if (currentUserId) {
      await client.query(`SET LOCAL myapp.current_user_id = '${currentUserId}'`);
    }

    let space_id = body_space_id != null ? body_space_id : null
    let resolved_lot_id = lot_id != null ? lot_id : null
    let allowedType = null;

    // 1. Resolve Space ID and LOT ID (This fixes your null lot_id error)
    if (space_code) {
      const spaceResult = await client.query(
        `SELECT ps.space_id, ps.lot_id, pl.vehicle_type AS allowed_type 
         FROM public.parkingspace ps JOIN public.parkinglot pl ON ps.lot_id = pl.lot_id
         WHERE ps.space_code = $1 LIMIT 1`, [space_code]
      )
      if (spaceResult.rows.length === 0) throw new Error('Parking space not found');
      
      allowedType = spaceResult.rows[0].allowed_type;
      space_id = spaceResult.rows[0].space_id;
      // If lot_id was null in the request, we use the one from the database
      resolved_lot_id = resolved_lot_id != null ? resolved_lot_id : spaceResult.rows[0].lot_id;
    }

    if (!resolved_lot_id) throw new Error('Lot ID is required but could not be resolved.');

    // 2. Resolve/Update Vehicle
    let vehicle_id;
    let actual_vehicle_type = vehicle_type || 'Car'; 
    const vCheck = await client.query(`SELECT vehicle_id, vehicle_type FROM public.vehicle WHERE plate_number = $1 LIMIT 1`, [plate_number]);

    if (vCheck.rows.length > 0) {
      vehicle_id = vCheck.rows[0].vehicle_id;
      actual_vehicle_type = vCheck.rows[0].vehicle_type; 
      if (brand || model || color) {
        await client.query(
          `UPDATE public.vehicle SET brand = COALESCE($1, brand), model = COALESCE($2, model), color = COALESCE($3, color) WHERE vehicle_id = $4`,
          [brand || null, model || null, color || null, vehicle_id]
        );
      }
    } else {
      const vInsert = await client.query(
        `INSERT INTO public.vehicle (plate_number, vehicle_type, brand, model, color) VALUES ($1, $2, $3, $4, $5) RETURNING vehicle_id`,
        [plate_number, actual_vehicle_type, brand || null, model || null, color || null]
      );
      vehicle_id = vInsert.rows[0].vehicle_id;
    }

    // 3. Strict Overlap Check
    const overlapCheck = await client.query(
      `SELECT reservation_id FROM public.reservation 
       WHERE space_id = $1 AND status = 'Active' AND start_at < $2 AND end_at > $3 LIMIT 1`,
      [space_id, endDate, startDate]
    );

    if (overlapCheck.rows.length > 0) throw new Error('This slot is already reserved.');

    // 4. Create Reservation (Including lot_id and series_id)
    const result = await client.query(`
      INSERT INTO public.reservation (lot_id, space_id, vehicle_id, user_id, start_at, end_at, status, notes, name, series_id) 
      VALUES ($1, $2, $3, $4, $5, $6, COALESCE($7, 'Active'), $8, $9, $10) RETURNING *
    `, [resolved_lot_id, space_id, vehicle_id, user_id || null, startDate, endDate, status, notes || null, name || null, series_id || null]);

    await client.query('COMMIT');
    return res.status(201).json({ success: true, reservation: result.rows[0] });

  } catch (err) {
    await client.query('ROLLBACK');
    return res.status(400).json({ error: err.message });
  } finally {
    client.release();
  }
})

/**
 * BULK RESERVATION SYSTEM
 * Handles both Single (One-time) and Series (Monthly/Weekly) bookings.
 * Ensures Atomic transactions (All days succeed or none do).
 */
router.post('/bulk', authenticateToken, async (req, res) => {
  const { 
    dates,           // Array of { start_at, end_at }
    lot_id, 
    space_id, 
    space_code, 
    plate_number, 
    vehicle_type, 
    name, 
    series_id, 
    user_id, 
    brand, 
    model, 
    color, 
    notes,
    booking_type    // 'one-time' or 'monthly'
  } = req.body;

  // 1. Basic Validation
  if (!dates || !Array.isArray(dates) || dates.length === 0) {
    return res.status(400).json({ error: 'An array of dates is required' });
  }
  if (!plate_number) return res.status(400).json({ error: 'Plate number is required' });

  const client = await pool.connect();
  
  try {
    await client.query('BEGIN');

    // Set auditing context if your DB uses the current_user_id trigger
    const currentUserId = req.user?.user_id || req.user?.id;
    if (currentUserId) {
      await client.query(`SET LOCAL myapp.current_user_id = '${currentUserId}'`);
    }

    // 2. Resolve IDs (Space and Lot)
    let resolvedSpaceId = space_id;
    let resolvedLotId = lot_id;

    // If only space_code is provided (standard for the Map), look up the IDs
    if (space_code) {
      const sRes = await client.query(
        `SELECT ps.space_id, ps.lot_id 
         FROM public.parkingspace ps 
         WHERE ps.space_code = $1 LIMIT 1`, 
        [space_code]
      );
      if (sRes.rows.length === 0) throw new Error(`Parking space ${space_code} not found.`);
      resolvedSpaceId = sRes.rows[0].space_id;
      resolvedLotId = resolvedLotId || sRes.rows[0].lot_id;
    }

    if (!resolvedLotId) throw new Error('Lot ID could not be resolved. Check slot configuration.');

    // 3. Resolve/Update Vehicle
    let vehicle_id;
    const vCheck = await client.query(`SELECT vehicle_id FROM public.vehicle WHERE plate_number = $1 LIMIT 1`, [plate_number]);
    
    if (vCheck.rows.length > 0) {
      vehicle_id = vCheck.rows[0].vehicle_id;
      // Update details if they provided brand/model/color
      if (brand || model || color) {
        await client.query(
          `UPDATE public.vehicle SET brand = COALESCE($1, brand), model = COALESCE($2, model), color = COALESCE($3, color) WHERE vehicle_id = $4`,
          [brand || null, model || null, color || null, vehicle_id]
        );
      }
    } else {
      const vIns = await client.query(
        `INSERT INTO public.vehicle (plate_number, vehicle_type, brand, model, color) VALUES ($1, $2, $3, $4, $5) RETURNING vehicle_id`,
        [plate_number, vehicle_type || 'Car', brand || null, model || null, color || null]
      );
      vehicle_id = vIns.rows[0].vehicle_id;
    }

    // 4. Create the Parent Series Record (FIXES THE FOREIGN KEY ERROR)
    // We only create this if it's a series or if your DB strictly requires it for one-time bookings
    if (series_id) {
      const seriesStart = new Date(dates[0].start_at);
      const seriesEnd = new Date(dates[dates.length - 1].end_at);

      await client.query(`
        INSERT INTO public.reservation_series (series_id, user_id, plan_type, start_date, end_date)
        VALUES ($1, $2, $3, $4, $5)
        ON CONFLICT (series_id) DO NOTHING
      `, [
        series_id, 
        user_id || null, 
        booking_type === 'monthly' ? 'Monthly' : 'One-time', 
        seriesStart, 
        seriesEnd
      ]);
    }

    // 5. Insert Loop with Conflict Checking
    const results = [];
    for (const slot of dates) {
      const start = new Date(slot.start_at);
      const end = new Date(slot.end_at);

      // Strict Overlap Check for this specific slot and time
      const overlap = await client.query(
        `SELECT 1 FROM public.reservation 
         WHERE space_id = $1 AND status = 'Active' AND start_at < $2 AND end_at > $3 LIMIT 1`,
        [resolvedSpaceId, end, start]
      );

      if (overlap.rows.length > 0) {
        throw new Error(`Conflict detected on ${start.toLocaleDateString()}. This slot is already booked.`);
      }

      const resInsert = await client.query(`
        INSERT INTO public.reservation (lot_id, space_id, vehicle_id, user_id, start_at, end_at, name, series_id, status, notes)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'Active', $9)
        RETURNING reservation_id
      `, [resolvedLotId, resolvedSpaceId, vehicle_id, user_id || null, start, end, name, series_id || null, notes]);
      
      results.push(resInsert.rows[0].reservation_id);
    }

    // 6. Finalize Transaction
    await client.query('COMMIT');
    res.status(201).json({ 
      success: true, 
      count: results.length, 
      series_id: series_id,
      message: `${results.length} reservation(s) created successfully.` 
    });

  } catch (err) {
    await client.query('ROLLBACK');
    console.error("Bulk Reservation Error:", err.message);
    res.status(400).json({ error: err.message });
  } finally {
    client.release();
  }
});

// Active & By-Plate Lookups
router.get('/by-plate', authenticateToken, async (req, res) => {
  const { plate } = req.query;
  const rawPlate = typeof plate === 'string' ? plate.trim() : '';
  if (!rawPlate) return res.status(400).json({ error: 'plate query parameter is required' });

  try {
    const result = await pool.query(`
      SELECT r.reservation_id, r.lot_id, r.space_id, ps.space_code, ps.space_type, ps.status AS space_status,
             r.start_at, r.end_at, r.status, r.notes, r.name, v.plate_number, v.vehicle_type, v.brand, v.model, v.color
      FROM public.reservation r LEFT JOIN public.parkingspace ps ON ps.space_id = r.space_id
      JOIN public.vehicle v ON r.vehicle_id = v.vehicle_id WHERE v.plate_number ILIKE $1 AND COALESCE(r.status, 'Active') = 'Active'
      ORDER BY r.created_at DESC LIMIT 1
      `, [`%${rawPlate}%`]);
    return res.json({ reservation: result.rows[0] ?? null })
  } catch (err) { return res.status(500).json({ error: 'Database error', details: err.message }) }
})

router.get('/active', authenticateToken, async (req, res) => {
  const { space_code, space_id } = req.query
  if (!space_code && !space_id) return res.status(400).json({ error: 'Provide space_code or space_id' })

  try {
    let resolvedSpaceId = space_id != null ? Number(space_id) : null
    if (!resolvedSpaceId && space_code) {
      const spaceResult = await pool.query(`SELECT space_id FROM public.parkingspace WHERE space_code = $1 LIMIT 1`, [String(space_code)])
      if (spaceResult.rows.length === 0) return res.json({ reservation: null })
      resolvedSpaceId = spaceResult.rows[0].space_id
    }
    if (!resolvedSpaceId) return res.json({ reservation: null })

    const result = await pool.query(`
      SELECT r.reservation_id, r.lot_id, r.space_id, ps.space_code, r.start_at, r.end_at, r.status, r.created_at, r.notes, r.name,
             v.plate_number, v.vehicle_type, v.brand, v.model, v.color
      FROM public.reservation r LEFT JOIN public.parkingspace ps ON ps.space_id = r.space_id
      JOIN public.vehicle v ON r.vehicle_id = v.vehicle_id WHERE r.space_id = $1 AND COALESCE(r.status, 'Active') = 'Active'
      ORDER BY r.created_at DESC LIMIT 1
      `, [resolvedSpaceId])
    return res.json({ reservation: result.rows[0] ?? null })
  } catch (err) { return res.status(500).json({ error: 'Database error', details: err.message }) }
})

router.get('/', authenticateToken, async (req, res) => {
  const { lot_id, status, space_code, space_id } = req.query
  try {
    const where = [], params = [];
    const add = (clause, value) => { params.push(value); where.push(clause.replace('$?', `$${params.length}`)) }
    if (lot_id) add('r.lot_id = $?', lot_id)
    if (status) add('r.status = $?', status)
    if (space_id) add('r.space_id = $?', space_id)
    if (space_code) add('ps.space_code = $?', space_code)

    const result = await pool.query(`
      SELECT r.reservation_id, r.lot_id, r.space_id, ps.space_code, r.start_at, r.end_at, r.status, r.created_at, r.notes, r.name,
             v.plate_number, v.vehicle_type, v.brand, v.model, v.color
      FROM public.reservation r LEFT JOIN public.parkingspace ps ON ps.space_id = r.space_id
      JOIN public.vehicle v ON r.vehicle_id = v.vehicle_id ${where.length ? `WHERE ${where.join(' AND ')}` : ''}
      ORDER BY r.created_at DESC LIMIT 200
    `, params)
    res.json(result.rows)
  } catch (err) { res.status(500).json({ error: 'Database error', details: err.message }) }
})

router.patch('/:id/cancel', authenticateToken, async (req, res) => {
  const { id } = req.params;
  const currentUserId = req.user?.user_id || req.user?.id;
  const client = await pool.connect();

  try {
    await client.query('BEGIN');
    if (currentUserId) await client.query(`SET LOCAL myapp.current_user_id = '${currentUserId}'`);

    const resCheck = await client.query(`SELECT space_id, status FROM public.reservation WHERE reservation_id = $1`, [id]);
    if (resCheck.rows.length === 0) throw new Error('Reservation not found');
    if (resCheck.rows[0].status !== 'Active') throw new Error(`Cannot cancel a reservation that is already ${resCheck.rows[0].status}`);

    await client.query(`UPDATE public.reservation SET status = 'Cancelled' WHERE reservation_id = $1`, [id]);
    // Note: We NO LONGER update the physical parkingspace status here.

    await client.query('COMMIT');
    res.json({ success: true, message: 'Reservation cancelled successfully' });
  } catch (err) {
    await client.query('ROLLBACK');
    res.status(400).json({ error: err.message });
  } finally {
    client.release();
  }
});

export default router