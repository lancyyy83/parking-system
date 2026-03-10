// Routes/parkingHistory.js
import express from 'express';
import pool from '../db.js';

const router = express.Router();


router.get('/', async (req, res) => {
  try {
    let {
      page = '1',
      plate,
      vehicle_type,
      start_date,
      end_date,
      sort_by = 'entry_time',
      sort_order = 'desc',
    } = req.query;

    // Hardcode limit to 10
    const limitNum = 10;
    const pageNum = Math.max(1, parseInt(page, 10));
    const offset = (pageNum - 1) * limitNum;

    // Whitelist for safe sorting
    const allowedSortColumns = [
      'entry_time',
      'exit_time',
      'duration_minutes',
      'total_fee',
      'plate_number',
      'vehicle_type',
      'status',
    ];

    const sortColumn = allowedSortColumns.includes(sort_by) ? sort_by : 'entry_time';
    const sortDirection = sort_order.toLowerCase() === 'asc' ? 'ASC' : 'DESC';

    // Build base query
    let baseQuery = 'SELECT * FROM vw_parking_history WHERE 1=1';
    const params = [];
    let paramIndex = 1;

    if (plate && String(plate).trim()) {
      params.push(`%${String(plate).trim()}%`);
      baseQuery += ` AND plate_number ILIKE $${paramIndex++}`;
    }

    if (vehicle_type && vehicle_type !== 'All Types' && String(vehicle_type).trim()) {
      params.push(String(vehicle_type).trim());
      baseQuery += ` AND vehicle_type = $${paramIndex++}`;
    }

    if (start_date && String(start_date).trim()) {
      params.push(String(start_date).trim());
      baseQuery += ` AND entry_time >= $${paramIndex++}::timestamp`;
    }

    if (end_date && String(end_date).trim()) {
      params.push(String(end_date).trim());
      baseQuery += ` AND entry_time <= $${paramIndex++}::timestamp`;
    }

    // Count total matching rows
    const countQuery = baseQuery.replace('SELECT *', 'SELECT COUNT(*)');
    const countResult = await pool.query(countQuery, params);
    const total = parseInt(countResult.rows[0].count, 10);

    // Main query with sorting + pagination (limit hardcoded to 10)
    const finalQuery = `
      ${baseQuery}
      ORDER BY ${sortColumn} ${sortDirection}
      LIMIT 10 OFFSET $${paramIndex}
    `;

    params.push(offset);

    const result = await pool.query(finalQuery, params);

    res.status(200).json({
      success: true,
      data: result.rows,
      pagination: {
        total,
        page: pageNum,
        limit: limitNum,          // always 10
        totalPages: Math.ceil(total / limitNum),
        hasNext: pageNum * limitNum < total,
        hasPrev: pageNum > 1,
      },
    });
  } catch (err) {
    console.error('Error in /api/parking-history:', {
      message: err.message,
      stack: err.stack,
      query: err.query,
      params: req.query,
    });

    res.status(500).json({
      success: false,
      error: 'Failed to fetch parking history',
      message: process.env.NODE_ENV === 'development' ? err.message : undefined,
    });
  }
});

export default router;