import express from 'express'
import pool from '../db.js'

const router = express.Router()

// Create a new zone: inserts into parkinglot (zone) then parkingspace (slots)
router.post('/zone', async (req, res) => {
  const {
    zone,           // e.g. "A", "B", "E" (zone letter/id)
    zoneName,       // e.g. "Zone A" (for parkinglot.name)
    rows,
    cols,
    level,
    clinic_id = null,
    address = null,
    space_type = 'General',
  } = req.body || {}

  if (!zone || !rows || !cols || !level) {
    return res.status(400).json({
      error: 'Missing required fields',
      required: ['zone', 'rows', 'cols', 'level'],
    })
  }

  const name = zoneName || `Zone ${zone}`
  const capacity = rows * cols

  const client = await pool.connect()

  try {
    await client.query('BEGIN')

    // 1. Insert into parkinglot (the zone)
    const lotResult = await client.query(
      `INSERT INTO public.parkinglot (clinic_id, name, address, capacity)
       VALUES ($1, $2, $3, $4)
       RETURNING lot_id, name, capacity`,
      [clinic_id, name, address, capacity]
    )
    const lot = lotResult.rows[0]
    const lot_id = lot.lot_id

    // 2. Insert into parkingspace (the slots)
    const insertedSpaces = []
    for (let r = 1; r <= rows; r++) {
      for (let c = 1; c <= cols; c++) {
        const index = (r - 1) * cols + c
        const codeNumber = String(index).padStart(2, '0')
        const space_code = `${zone}${level}-${codeNumber}`

        const spaceResult = await client.query(
          `INSERT INTO public.parkingspace (lot_id, space_code, space_type, status)
           VALUES ($1, $2, $3, 'Available')
           RETURNING space_id, lot_id, space_code, space_type, status`,
          [lot_id, space_code, space_type]
        )
        insertedSpaces.push(spaceResult.rows[0])
      }
    }

    await client.query('COMMIT')

    res.status(201).json({
      success: true,
      lot: { lot_id, name, capacity },
      spaces: insertedSpaces,
    })
  } catch (err) {
    await client.query('ROLLBACK')
    console.error('Error creating zone:', err)
    res.status(500).json({ error: 'Database error', details: err.message })
  } finally {
    client.release()
  }
})

// Fetch all parking lots (zones)
router.get('/lots', async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT lot_id, clinic_id, name, address, capacity
       FROM public.parkinglot
       ORDER BY lot_id`
    )
    res.json(result.rows)
  } catch (err) {
    console.error('Error fetching lots:', err)
    res.status(500).json({ error: 'Database error', details: err.message })
  }
})

// (Optional) fetch spaces by lot_id
router.get('/', async (req, res) => {
  const { lot_id } = req.query

  try {
    const params = []
    const where = []

    if (lot_id) {
      params.push(lot_id)
      where.push(`lot_id = $${params.length}`)
    }

    const query = `
      SELECT space_id, lot_id, space_code, space_type, status
      FROM public.parkingspace
      ${where.length ? `WHERE ${where.join(' AND ')}` : ''}
      ORDER BY lot_id, space_code
    `

    const result = await pool.query(query, params)
    res.json(result.rows)
  } catch (err) {
    console.error('Error fetching parking spaces:', err)
    res.status(500).json({ error: 'Database error', details: err.message })
  }
})

export default router

