import express from 'express'
import pool from '../db.js'
import { authenticateToken } from './authmiddleware.js'

const router = express.Router()

// Create a reservation
router.post('/', authenticateToken, async (req, res) => {
  const body = req.body || {}
  const {
    lot_id,
    space_code,
    space_id: body_space_id,
    start_at,
    end_at,
    status,
    name, // <-- Name is captured here
    plate_number,
    vehicle_type,
    brand,
    model,
    color,
    notes, // <-- Notes are captured here
    user_id
  } = body

  if (!space_code && (body_space_id == null || lot_id == null)) {
    return res.status(400).json({
      error: 'Either space_code (to resolve space_id and lot_id) or both space_id and lot_id are required',
    })
  }

  if (!start_at || !end_at) {
    return res.status(400).json({ error: 'Missing required fields: start_at, end_at' })
  }

  if (!plate_number) {
    return res.status(400).json({ error: 'Plate number is required' })
  }

  const startDate = new Date(start_at)
  const endDate = new Date(end_at)
  
  if (Number.isNaN(startDate.getTime()) || Number.isNaN(endDate.getTime())) {
    return res.status(400).json({ error: 'Invalid start_at or end_at timestamp' })
  }
  if (endDate <= startDate) {
    return res.status(400).json({ error: 'end_at must be after start_at' })
  }

  // Grab the ID of the logged-in Cashier/Admin from the token
  const currentUserId = req.user?.user_id || req.user?.id;

  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    // WHISPER THE USER ID TO POSTGRESQL FOR THE AUDIT TRAIL
    if (currentUserId) {
      await client.query(`SET LOCAL myapp.current_user_id = '${currentUserId}'`);
    }

    let space_id = body_space_id != null ? body_space_id : null
    let resolved_lot_id = lot_id != null ? lot_id : null
    let allowedType = null;

    // 1. Resolve Space ID and Get Allowed Type
    if (space_code) {
      const spaceResult = await client.query(
        `SELECT ps.space_id, ps.lot_id, pl.vehicle_type AS allowed_type 
         FROM public.parkingspace ps
         JOIN public.parkinglot pl ON ps.lot_id = pl.lot_id
         WHERE ps.space_code = $1 LIMIT 1`,
        [space_code]
      )
      
      if (spaceResult.rows.length === 0) throw new Error('Parking space not found');
      
      allowedType = spaceResult.rows[0].allowed_type;
      space_id = spaceResult.rows[0].space_id;
      resolved_lot_id = resolved_lot_id != null ? resolved_lot_id : spaceResult.rows[0].lot_id;
    }

    if (resolved_lot_id == null || space_id == null) {
      throw new Error('lot_id and space_id could not be resolved')
    }

    // 2. Resolve Vehicle ID and GET ACTUAL VEHICLE TYPE
    let vehicle_id;
    let actual_vehicle_type = vehicle_type || 'Car'; 

    const vCheck = await client.query(
      `SELECT vehicle_id, vehicle_type FROM public.vehicle WHERE plate_number = $1 LIMIT 1`, 
      [plate_number]
    );

    if (vCheck.rows.length > 0) {
      // Vehicle exists
      vehicle_id = vCheck.rows[0].vehicle_id;
      actual_vehicle_type = vCheck.rows[0].vehicle_type; 
    } else {
      // New vehicle
      const vInsert = await client.query(
        `INSERT INTO public.vehicle (plate_number, vehicle_type, brand, model, color) 
         VALUES ($1, $2, $3, $4, $5) RETURNING vehicle_id`,
        [plate_number, actual_vehicle_type, brand || null, model || null, color || null]
      );
      vehicle_id = vInsert.rows[0].vehicle_id;
    }

    // 3. STRICT TYPE VALIDATION
    if (allowedType && String(allowedType).trim().toLowerCase() !== String(actual_vehicle_type).trim().toLowerCase()) {
      throw new Error(`Reservation Denied: Plate ${plate_number} is registered as a ${actual_vehicle_type}. You cannot reserve a ${allowedType} slot for it.`);
    }

    // 4. Create Reservation (FIXED: Added name to columns and $9 to VALUES)
    const rQuery = `
      INSERT INTO public.reservation (
        lot_id, space_id, vehicle_id, user_id, start_at, end_at, status, notes, name
      ) VALUES (
        $1, $2, $3, $4, $5, $6, COALESCE($7, 'Active'), $8, $9
      ) RETURNING *
    `;
    const rParams = [
      resolved_lot_id, 
      space_id, 
      vehicle_id, 
      user_id || null, 
      startDate, 
      endDate, 
      status, 
      notes || null,
      name || null  // <-- Added Name here
    ];
    
    const result = await client.query(rQuery, rParams);

    // 5. Update Space Status
    await client.query(`UPDATE public.parkingspace SET status = 'Reserved' WHERE space_id = $1`, [space_id]);

    await client.query('COMMIT');
    return res.status(201).json({ success: true, reservation: result.rows[0] });

  } catch (err) {
    await client.query('ROLLBACK');
    return res.status(400).json({ error: err.message });
  } finally {
    client.release();
  }
})

// Lookup an active reservation by plate number
router.get('/by-plate', authenticateToken, async (req, res) => {
  const { plate } = req.query
  const rawPlate = typeof plate === 'string' ? plate.trim() : ''

  if (!rawPlate) return res.status(400).json({ error: 'plate query parameter is required' })

  try {
    const likePlate = `%${rawPlate}%`

    // FIXED: Added r.name and r.notes to SELECT
    const result = await pool.query(
      `
      SELECT r.reservation_id, r.lot_id, r.space_id, ps.space_code, ps.space_type, ps.status AS space_status,
             r.start_at, r.end_at, r.status, r.notes, r.name,
             v.plate_number, v.vehicle_type, v.brand, v.model, v.color
      FROM public.reservation r
      LEFT JOIN public.parkingspace ps ON ps.space_id = r.space_id
      JOIN public.vehicle v ON r.vehicle_id = v.vehicle_id
      WHERE v.plate_number ILIKE $1
        AND COALESCE(r.status, 'Active') = 'Active'
      ORDER BY r.created_at DESC
      LIMIT 1
      `,
      [likePlate]
    )

    return res.json({ reservation: result.rows[0] ?? null })
  } catch (err) {
    return res.status(500).json({ error: 'Database error', details: err.message })
  }
})

// Get the active reservation for a given space
router.get('/active', authenticateToken, async (req, res) => {
  const { space_code, space_id } = req.query

  if (!space_code && !space_id) {
    return res.status(400).json({ error: 'Provide space_code or space_id' })
  }

  try {
    let resolvedSpaceId = space_id != null ? Number(space_id) : null

    if (!resolvedSpaceId && space_code) {
      const spaceResult = await pool.query(
        `SELECT space_id FROM public.parkingspace WHERE space_code = $1 LIMIT 1`,
        [String(space_code)]
      )
      if (spaceResult.rows.length === 0) return res.json({ reservation: null })
      resolvedSpaceId = spaceResult.rows[0].space_id
    }

    if (!resolvedSpaceId) return res.json({ reservation: null })

    // FIXED: Added r.name and r.notes to SELECT
    const result = await pool.query(
      `
      SELECT r.reservation_id, r.lot_id, r.space_id, ps.space_code,
             r.start_at, r.end_at, r.status, r.created_at, r.notes, r.name,
             v.plate_number, v.vehicle_type, v.brand, v.model, v.color
      FROM public.reservation r
      LEFT JOIN public.parkingspace ps ON ps.space_id = r.space_id
      JOIN public.vehicle v ON r.vehicle_id = v.vehicle_id
      WHERE r.space_id = $1
        AND COALESCE(r.status, 'Active') = 'Active'
      ORDER BY r.created_at DESC
      LIMIT 1
      `,
      [resolvedSpaceId]
    )

    return res.json({ reservation: result.rows[0] ?? null })
  } catch (err) {
    return res.status(500).json({ error: 'Database error', details: err.message })
  }
})

// List reservations
router.get('/', authenticateToken, async (req, res) => {
  const { lot_id, status, space_code, space_id } = req.query
  try {
    const where = []
    const params = []

    const add = (clause, value) => {
      params.push(value)
      where.push(clause.replace('$?', `$${params.length}`))
    }

    if (lot_id) add('r.lot_id = $?', lot_id)
    if (status) add('r.status = $?', status)
    if (space_id) add('r.space_id = $?', space_id)
    if (space_code) add('ps.space_code = $?', space_code)

    // FIXED: Added r.name and r.notes to SELECT
    const query = `
      SELECT r.reservation_id, r.lot_id, r.space_id, ps.space_code,
             r.start_at, r.end_at, r.status, r.created_at, r.notes, r.name,
             v.plate_number, v.vehicle_type, v.brand, v.model, v.color
      FROM public.reservation r
      LEFT JOIN public.parkingspace ps ON ps.space_id = r.space_id
      JOIN public.vehicle v ON r.vehicle_id = v.vehicle_id
      ${where.length ? `WHERE ${where.join(' AND ')}` : ''}
      ORDER BY r.created_at DESC
      LIMIT 200
    `

    const result = await pool.query(query, params)
    res.json(result.rows)
  } catch (err) {
    res.status(500).json({ error: 'Database error', details: err.message })
  }
})

// Cancel a reservation
router.patch('/:id/cancel', authenticateToken, async (req, res) => {
  const { id } = req.params;
  const currentUserId = req.user?.user_id || req.user?.id;
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    if (currentUserId) {
      await client.query(`SET LOCAL myapp.current_user_id = '${currentUserId}'`);
    }

    const resCheck = await client.query(
      `SELECT space_id, status FROM public.reservation WHERE reservation_id = $1`,
      [id]
    );

    if (resCheck.rows.length === 0) throw new Error('Reservation not found');
    if (resCheck.rows[0].status !== 'Active') throw new Error(`Cannot cancel a reservation that is already ${resCheck.rows[0].status}`);

    const spaceId = resCheck.rows[0].space_id;

    await client.query(
      `UPDATE public.reservation SET status = 'Cancelled' WHERE reservation_id = $1`,
      [id]
    );

    if (spaceId) {
      await client.query(
        `UPDATE public.parkingspace SET status = 'Available' WHERE space_id = $1`,
        [spaceId]
      );
    }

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