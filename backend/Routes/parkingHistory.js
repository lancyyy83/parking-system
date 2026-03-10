// Routes/parkingHistory.js
import express from 'express';
import pool from '../db.js';

const router = express.Router();

router.get('/', async (req, res) => {
  try {
    const { 
      page = 1, 
      limit = 20, 
      plate, 
      vehicle_type, 
      start_date, 
      end_date 
    } = req.query;

    const offset = (page - 1) * limit;

    let query = 'SELECT * FROM vw_parking_history WHERE 1=1';
    const params = [];

    if (plate) {
      params.push(`%${plate}%`);
      query += ` AND plate_number ILIKE $${params.length}`;
    }

    if (vehicle_type && vehicle_type !== 'All Types') {
      params.push(vehicle_type);
      query += ` AND vehicle_type = $${params.length}`;
    }

    if (start_date) {
      params.push(start_date);
      query += ` AND entry_time >= $${params.length}`;
    }

    if (end_date) {
      params.push(end_date);
      query += ` AND entry_time <= $${params.length}`;
    }

    // Total count for pagination
    const countQuery = query.replace('SELECT *', 'SELECT COUNT(*)');
    const countResult = await pool.query(countQuery, params);
    const total = parseInt(countResult.rows[0].count);

    // Main query with pagination + ordering
    query += ' ORDER BY entry_time DESC LIMIT $' + (params.length + 1) + ' OFFSET $' + (params.length + 2);
    params.push(limit, offset);

    const result = await pool.query(query, params);

    res.json({
      data: result.rows,
      total,
      page: parseInt(page),
      limit: parseInt(limit),
      totalPages: Math.ceil(total / limit)
    });
  } catch (err) {
    console.error('Error fetching parking history:', err);
    res.status(500).json({ error: 'Failed to fetch history' });
  }
});


export default router;