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
    address = null,
    space_type = 'General',
    vehicle_type = 'Car',
  } = req.body || {}

  if (!zone || !rows || !cols) {
    return res.status(400).json({
      error: 'Missing required fields',
      required: ['zone', 'rows', 'cols'],
    })
  }

  const name = zoneName || `Zone ${zone}`
  const capacity = rows * cols

  const client = await pool.connect()

  try {
    await client.query('BEGIN')

    // 1. Insert into parkinglot (with vehicle_type, rows, cols if columns exist)
    let lotResult
    try {
      lotResult = await client.query(
        `INSERT INTO public.parkinglot (name, address, capacity, vehicle_type, rows, cols)
         VALUES ($1, $2, $3, $4, $5, $6)
         RETURNING lot_id, name, capacity`,
        [name, address, capacity, vehicle_type, rows, cols]
      )
    } catch (colErr) {
      if (colErr?.code === '42703' || (colErr?.message && colErr.message.includes('column'))) {
        await client.query('ROLLBACK')
        await client.query('BEGIN')
        lotResult = await client.query(
          `INSERT INTO public.parkinglot (name, address, capacity)
           VALUES ($1, $2, $3)
           RETURNING lot_id, name, capacity`,
          [name, address, capacity]
        )
      } else throw colErr
    }
    const lot = lotResult.rows[0]
    const lot_id = lot.lot_id

    // 2. Insert into parkingspace (the slots)
    const insertedSpaces = []
    for (let r = 1; r <= rows; r++) {
      for (let c = 1; c <= cols; c++) {
        const index = (r - 1) * cols + c
        const codeNumber = String(index).padStart(2, '0')
        // Slot code format: ZONE-NN (no level)
        const space_code = `${zone}-${codeNumber}`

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
    let result
    try {
      result = await pool.query(
        `SELECT lot_id, name, address, capacity, vehicle_type, rows, cols
         FROM public.parkinglot
         ORDER BY lot_id`
      )
    } catch (e) {
      if (e?.code === '42703' || (e?.message && e.message.includes('column'))) {
        result = await pool.query(
          `SELECT lot_id, name, address, capacity
           FROM public.parkinglot
           ORDER BY lot_id`
        )
      } else throw e
    }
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

// Update an existing zone (lot) and regenerate its spaces
router.put('/zone/:lot_id', async (req, res) => {
  const { lot_id } = req.params
  const {
    zone, // zone code used for space_code prefix (e.g. M1, C2)
    zoneName,
    rows,
    cols,
    address = null,
    space_type = 'General',
    vehicle_type = 'Car',
  } = req.body || {}

  if (!lot_id || !zone || !rows || !cols) {
    return res.status(400).json({
      error: 'Missing required fields',
      required: ['lot_id', 'zone', 'rows', 'cols'],
    })
  }

  const name = zoneName || `Zone ${zone}`
  const capacity = rows * cols

  const client = await pool.connect()
  try {
    await client.query('BEGIN')

    // Update lot (fallback if optional columns don't exist)
    try {
      await client.query(
        `UPDATE public.parkinglot
         SET name = $1,
             address = $2,
             capacity = $3,
             vehicle_type = $4,
             rows = $5,
             cols = $6
         WHERE lot_id = $7`,
        [name, address, capacity, vehicle_type, rows, cols, lot_id]
      )
    } catch (e) {
      if (e?.code === '42703' || (e?.message && e.message.includes('column'))) {
        await client.query(
          `UPDATE public.parkinglot
           SET name = $1,
               address = $2,
               capacity = $3
           WHERE lot_id = $4`,
          [name, address, capacity, lot_id]
        )
      } else throw e
    }

    // Regenerate spaces (simplest behavior: reset layout + statuses)
    await client.query(`DELETE FROM public.parkingspace WHERE lot_id = $1`, [lot_id])

    const insertedSpaces = []
    for (let r = 1; r <= rows; r++) {
      for (let c = 1; c <= cols; c++) {
        const index = (r - 1) * cols + c
        const codeNumber = String(index).padStart(2, '0')
        const space_code = `${zone}-${codeNumber}`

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
    return res.json({
      success: true,
      lot: { lot_id: Number(lot_id), name, capacity },
      spaces: insertedSpaces,
    })
  } catch (err) {
    await client.query('ROLLBACK')
    console.error('Error updating zone:', err)
    return res.status(500).json({ error: 'Database error', details: err.message })
  } finally {
    client.release()
  }
})

export default router

