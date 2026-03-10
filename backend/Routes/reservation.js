import express from 'express'
import pool from '../db.js'

const router = express.Router()

// Create a reservation (inserts into public.reservation)
// Schema: vehicle_id, lot_id NOT NULL, space_id, start_at, end_at, status
router.post('/', async (req, res) => {
  const body = req.body || {}
  const {
    vehicle_id,
    lot_id,
    space_code,
    space_id: body_space_id,
    start_at,
    end_at,
    status,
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
        vehicle_id,
        lot_id,
        space_id,
        start_at,
        end_at,
        status
      ) VALUES (
        $1, $2, $3, $4, $5, COALESCE($6, 'Active')
      )
      RETURNING reservation_id, vehicle_id, lot_id, space_id, start_at, end_at, status, created_at
    `

    const params = [
      vehicle_id ?? null,
      resolved_lot_id,
      space_id,
      startDate,
      endDate,
      status ?? 'Active',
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

// Optional: list reservations (new schema: no clinic_id, appt_id)
router.get('/', async (req, res) => {
  const { lot_id, status } = req.query
  try {
    const where = []
    const params = []

    const add = (clause, value) => {
      params.push(value)
      where.push(clause.replace('$?', `$${params.length}`))
    }

    if (lot_id) add('r.lot_id = $?', lot_id)
    if (status) add('r.status = $?', status)

    const query = `
      SELECT r.reservation_id,
             r.vehicle_id,
             r.lot_id,
             r.space_id,
             ps.space_code,
             r.start_at,
             r.end_at,
             r.status,
             r.created_at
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

