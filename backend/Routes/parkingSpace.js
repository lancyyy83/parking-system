import express from 'express'
import pool from '../db.js'

// 1. 👇 IMPORT THE MIDDLEWARE
import { authenticateToken } from "./authmiddleware.js";

const router = express.Router()

// Create a new zone: inserts into parkinglot (zone) then parkingspace (slots)
// 2. 👇 ADD MIDDLEWARE
router.post('/zone', authenticateToken, async (req, res) => {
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

  // 👇 Grab the ID safely from the token
  const userId = req.user?.user_id || req.user?.id;

  const name = zoneName || `Zone ${zone}`
  const capacity = rows * cols

  const client = await pool.connect()

  try {
    await client.query('BEGIN')
    
    // 3. 👇 WHISPER THE ID TO POSTGRESQL FOR THIS TRANSACTION
    if (userId) {
        await client.query(`SET LOCAL myapp.current_user_id = '${userId}'`);
    }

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
        
        // Re-whisper the ID since we started a new BEGIN block!
        if (userId) await client.query(`SET LOCAL myapp.current_user_id = '${userId}'`);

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
// 👇 PROTECT READ ROUTE
router.get('/lots', authenticateToken, async (req, res) => {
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
// 👇 PROTECT READ ROUTE
router.get('/', authenticateToken, async (req, res) => {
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
// 👇 ADD MIDDLEWARE
router.put('/zone/:lot_id', authenticateToken, async (req, res) => {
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

  // 👇 Grab the ID safely from the token
  const userId = req.user?.user_id || req.user?.id;

  const name = zoneName || `Zone ${zone}`

  const client = await pool.connect()
  try {
    await client.query('BEGIN')

    // 👇 WHISPER THE ID TO POSTGRESQL FOR THIS TRANSACTION
    if (userId) {
        await client.query(`SET LOCAL myapp.current_user_id = '${userId}'`);
    }

    // Update lot (fallback if optional columns don't exist)
    try {
      await client.query(
        `UPDATE public.parkinglot
         SET name = $1,
             address = $2,
             vehicle_type = $3,
             rows = $4,
             cols = $5
         WHERE lot_id = $6`,
        [name, address, vehicle_type, rows, cols, lot_id]
      )
    } catch (e) {
      if (e?.code === '42703' || (e?.message && e.message.includes('column'))) {
        await client.query(
          `UPDATE public.parkinglot
           SET name = $1,
               address = $2
           WHERE lot_id = $3`,
          [name, address, lot_id]
        )
      } else throw e
    }

    await client.query('COMMIT')
    return res.json({
      success: true,
      lot: { lot_id: Number(lot_id), name },
    })
  } catch (err) {
    await client.query('ROLLBACK')
    console.error('Error updating zone:', err)
    return res.status(500).json({ error: 'Database error', details: err.message })
  } finally {
    client.release()
  }
})


// 👇 UPDATED /lots → now returns full structure with spaces (what Booking.tsx needs)
router.get('/lots', authenticateToken, async (req, res) => {
  try {
    const lotsRes = await pool.query(`
      SELECT lot_id, name, address, capacity, vehicle_type, rows, cols 
      FROM public.parkinglot 
      ORDER BY lot_id
    `);

    const spacesRes = await pool.query(`
      SELECT space_id, lot_id, space_code, space_type, status 
      FROM public.parkingspace 
      ORDER BY lot_id, space_code
    `);

    const lots = lotsRes.rows;
    const spacesMap = {};

    spacesRes.rows.forEach(s => {
      if (!spacesMap[s.lot_id]) spacesMap[s.lot_id] = [];
      spacesMap[s.lot_id].push(s);
    });

    lots.forEach(lot => {
      lot.spaces = spacesMap[lot.lot_id] || [];
    });

    res.json(lots);   // ← exactly what Booking.tsx expects
  } catch (err) {
    console.error('Error fetching lots+spaces:', err);
    res.status(500).json({ error: 'Database error', details: err.message });
  }
});

// 👇 NEW: Vehicle lookup for plate autofill
router.get('/vehicles', authenticateToken, async (req, res) => {
  const { plate } = req.query;
  if (!plate) return res.status(400).json({ error: 'plate query parameter required' });

  try {
    const result = await pool.query(`
      SELECT 
        plate_number, 
        brand, 
        model, 
        color, 
        vt.type_name AS vehicle_type
      FROM vehicle v
      LEFT JOIN vehicle_types vt ON v.type_id = vt.type_id
      WHERE v.plate_number ILIKE $1
      LIMIT 1
    `, [`%${plate.trim()}%`]);

    res.json(result.rows.length ? result.rows[0] : []);
  } catch (err) {
    res.status(500).json({ error: 'Database error' });
  }
});


export default router