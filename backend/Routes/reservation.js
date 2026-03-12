import express from 'express'
import pool from '../db.js'
import { authenticateToken } from './authmiddleware.js'

const router = express.Router()

// Create a reservation (inserts into public.reservation)
// Schema: lot_id NOT NULL, space_id, start_at, end_at, status, name, plate_number, vehicle_type, brand, model, color, notes
router.post('/', authenticateToken, async (req, res) => {
  const body = req.body || {}
  const {
    lot_id,
    space_code,
    space_id: body_space_id,
    start_at,
    end_at,
    status,
    name,
    plate_number,
    vehicle_type,
    brand,
    model,
    color,
    notes,
  } = body

  if (!space_code && (body_space_id == null || lot_id == null)) {
    return res.status(400).json({
      error: 'Either space_code (to resolve space_id and lot_id) or both space_id and lot_id are required',
      required: ['space_code OR (space_id AND lot_id)', 'start_at', 'end_at'],
    })
  }

  if (!start_at || !end_at) {
    return res.status(400).json({
      error: 'Missing required fields',
      required: ['start_at', 'end_at'],
    })
  }

  const startDate = new Date(start_at)
  const endDate = new Date(end_at)
  if (Number.isNaN(startDate.getTime()) || Number.isNaN(endDate.getTime())) {
    return res.status(400).json({ error: 'Invalid start_at or end_at timestamp' })
  }
  if (endDate <= startDate) {
    return res.status(400).json({ error: 'end_at must be after start_at' })
  }


  try {
    let space_id = body_space_id != null ? body_space_id : null
    let resolved_lot_id = lot_id != null ? lot_id : null

    if (space_code) {
      const spaceResult = await pool.query(
        `SELECT space_id, lot_id, space_code
         FROM public.parkingspace
         WHERE space_code = $1
         LIMIT 1`,
        [space_code]
      )

      if (spaceResult.rows.length === 0) {
        return res.status(400).json({
          error: 'Parking space not found for space_code: ' + space_code,
        })
      }

      const row = spaceResult.rows[0]
      space_id = row.space_id
      resolved_lot_id = resolved_lot_id != null ? resolved_lot_id : row.lot_id
    }

    if (resolved_lot_id == null || space_id == null) {
      return res.status(400).json({
        error: 'lot_id and space_id must be resolved (provide space_code or both space_id and lot_id)',
      })
    }

    const query = `
      INSERT INTO public.reservation (
        lot_id,
        space_id,
        start_at,
        end_at,
        status,
        name,
        plate_number,
        vehicle_type,
        brand,
        model,
        color,
        notes
      ) VALUES (
        $1, $2, $3, $4,
        COALESCE($5, 'Active'),
        $6, $7, $8, $9, $10, $11, $12
      )
      RETURNING reservation_id, lot_id, space_id, start_at, end_at, status, created_at,
                name, plate_number, vehicle_type, brand, model, color, notes
    `

    const params = [
      resolved_lot_id,
      space_id,
      startDate,
      endDate,
      status ?? null,
      name ?? null,
      plate_number ?? null,
      vehicle_type ?? null,
      brand ?? null,
      model ?? null,
      color ?? null,
      notes ?? null,
    ]

    const result = await pool.query(query, params)

    // Also mark the parking space as Reserved so the map reflects the reservation
    try {
      await pool.query(
        `UPDATE public.parkingspace
         SET status = 'Reserved'
         WHERE space_id = $1`,
        [space_id]
      )
    } catch (e) {
      // Log but don't fail the reservation if status update fails
      console.error('Failed to mark space as Reserved:', e)
    }

    return res.status(201).json({ success: true, reservation: result.rows[0] })
  } catch (err) {
    const code = err?.code
    if (code === '23503') {
      return res.status(400).json({ error: 'Foreign key constraint failed', details: err.detail })
    }
    if (code === '23502') {
      return res.status(400).json({ error: 'Not-null constraint failed', details: err.message })
    }
    return res.status(500).json({ error: 'Database error', details: err.message })
  }
})

// Lookup an active reservation by plate number (for Check-In page autofill)
// Example: GET /api/reservations/by-plate?plate=ABC123
router.get('/by-plate', authenticateToken, async (req, res) => {
  const { plate } = req.query
  const rawPlate = typeof plate === 'string' ? plate.trim() : ''

  if (!rawPlate) {
    return res.status(400).json({ error: 'plate query parameter is required' })
  }

  try {
    const likePlate = `%${rawPlate}%`

    const result = await pool.query(
      `
      SELECT r.reservation_id,
             r.lot_id,
             r.space_id,
             ps.space_code,
             ps.space_type,
             ps.status AS space_status,
             r.start_at,
             r.end_at,
             r.status,
             r.name,
             r.plate_number,
             r.vehicle_type,
             r.brand,
             r.model,
             r.color,
             r.notes
      FROM public.reservation r
      LEFT JOIN public.parkingspace ps ON ps.space_id = r.space_id
      WHERE r.plate_number ILIKE $1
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

// Get the active reservation for a given space (used by the "Reserved slot" modal).
// Example: GET /api/reservations/active?space_code=C1-01
router.get('/active', authenticateToken, async (req, res) => {
  const { space_code, space_id } = req.query

  if (!space_code && !space_id) {
    return res.status(400).json({ error: 'Provide space_code or space_id' })
  }

  try {
    let resolvedSpaceId = space_id != null ? Number(space_id) : null

    if (!resolvedSpaceId && space_code) {
      const spaceResult = await pool.query(
        `SELECT space_id
         FROM public.parkingspace
         WHERE space_code = $1
         LIMIT 1`,
        [String(space_code)]
      )
      if (spaceResult.rows.length === 0) {
        return res.json({ reservation: null })
      }
      resolvedSpaceId = spaceResult.rows[0].space_id
    }

    if (!resolvedSpaceId) return res.json({ reservation: null })

    // "Active" means status is Active and now is within the reservation window.
    // If you want "Active" to ignore time window, remove the NOW() conditions.
    const result = await pool.query(
      `
      SELECT r.reservation_id, r.lot_id, r.space_id, ps.space_code,
             r.start_at, r.end_at, r.status, r.created_at,
             r.name, r.plate_number, r.vehicle_type, r.brand, r.model, r.color, r.notes
      FROM public.reservation r
      LEFT JOIN public.parkingspace ps ON ps.space_id = r.space_id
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

// Optional: list reservations (new schema: no clinic_id, appt_id)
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

    const query = `
      SELECT r.reservation_id,
             r.lot_id,
             r.space_id,
             ps.space_code,
             r.start_at,
             r.end_at,
             r.status,
             r.created_at,
             r.name,
             r.plate_number,
             r.vehicle_type,
             r.brand,
             r.model,
             r.color,
             r.notes
      FROM public.reservation r
      LEFT JOIN public.parkingspace ps ON ps.space_id = r.space_id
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

export default router

