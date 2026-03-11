// Routes/parkingHistory.js
import express from 'express';
import pool from '../db.js';

const router = express.Router();

router.get('/', async (req, res) => {
  try {
    let {
      page = '1',
      limit = '10',
      plate,
      vehicle_type,
      monthFilter,          // ← new: read this directly
      sort_by = 'entry_time',
      sort_order = 'desc',
    } = req.query;

    // GET /api/parking-history/months
router.get('/months', async (req, res) => {
  try {
    const query = `
      SELECT DISTINCT TO_CHAR(entry_time, 'YYYY-MM') AS month_value,
                      TO_CHAR(entry_time, 'Mon YYYY') AS month_label
      FROM vw_parking_history
      ORDER BY month_value DESC
    `;
    const result = await pool.query(query);
    res.json({
      success: true,
      months: result.rows.map(r => ({ label: r.month_label, value: r.month_value })),
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, error: 'Failed to fetch months' });
  }
});
     
    console.log('Received query params:', req.query);
    console.log('monthFilter received:', monthFilter);
    const pageNum = Math.max(1, parseInt(page, 10));
    const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10)));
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

    // Build WHERE clause
    let baseWhere = 'WHERE 1=1';
    const params = [];
    let paramIndex = 1;

    // Plate filter
    if (plate && String(plate).trim()) {
      params.push(`%${String(plate).trim()}%`);
      baseWhere += ` AND plate_number ILIKE $${paramIndex++}`;
    }

    // Vehicle type filter
    if (vehicle_type && vehicle_type !== 'All Types' && String(vehicle_type).trim()) {
      params.push(String(vehicle_type).trim());
      baseWhere += ` AND vehicle_type = $${paramIndex++}`;
    }

    // Month filter (e.g. "2026-03")
    if (monthFilter && monthFilter !== 'All Time' && /^\d{4}-\d{2}$/.test(monthFilter)) {
      const [year, month] = monthFilter.split('-').map(Number);
      baseWhere += ` AND EXTRACT(YEAR FROM entry_time) = $${paramIndex++}`;
      params.push(year);
      baseWhere += ` AND EXTRACT(MONTH FROM entry_time) = $${paramIndex++}`;
      params.push(month);
    }

    // ────────────────────────────────────────────────
    // Count total matching rows
    // ────────────────────────────────────────────────
    const countQuery = `SELECT COUNT(*) FROM vw_parking_history ${baseWhere}`;
    const countResult = await pool.query(countQuery, params);
    const total = parseInt(countResult.rows[0].count, 10);

    // ────────────────────────────────────────────────
    // Paginated data
    // ────────────────────────────────────────────────
    const dataQuery = `
      SELECT 
        vph.*,
        ps.space_code AS slot
      FROM vw_parking_history vph
      LEFT JOIN checkinevent e ON vph.session_id = e.session_id AND e.event_type = 'Entry'
      LEFT JOIN parkingspace ps ON e.space_id = ps.space_id
      ${baseWhere}
      ORDER BY ${sortColumn} ${sortDirection}
      LIMIT $${paramIndex++} OFFSET $${paramIndex++}
    `;
    const dataParams = [...params, limitNum, offset];
    const result = await pool.query(dataQuery, dataParams);

    // ────────────────────────────────────────────────
    // Full aggregates (revenue + average across ALL filtered rows)
    // ────────────────────────────────────────────────
    const statsQuery = `
      SELECT 
        COALESCE(SUM(total_fee), 0) AS total_revenue,
        CASE WHEN COUNT(*) > 0 THEN COALESCE(SUM(total_fee), 0)::numeric / COUNT(*) ELSE 0 END AS average_fee
      FROM vw_parking_history
      ${baseWhere}
    `;
    const statsResult = await pool.query(statsQuery, params);

    // GET /api/session-slot?session_id=...
router.get('/session-slot', async (req, res) => {
  const { session_id } = req.query;

  if (!session_id) {
    return res.status(400).json({ error: 'Missing session_id' });
  }

  try {
    const query = `
      SELECT ps.space_code AS slot
      FROM checkinevent e
      JOIN parkingspace ps ON e.space_id = ps.space_id
      WHERE e.session_id = $1
        AND e.event_type = 'Entry'
      LIMIT 1
    `;
    const result = await pool.query(query, [session_id]);

    if (result.rows.length === 0) {
      return res.json({ slot: null });
    }

    res.json({ slot: result.rows[0].slot });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

    res.status(200).json({
      success: true,
      data: result.rows,
      pagination: {
        total,
        page: pageNum,
        limit: limitNum,
        totalPages: Math.ceil(total / limitNum),
        hasNext: pageNum * limitNum < total,
        hasPrev: pageNum > 1,
      },
      stats: {
        totalRevenue: parseFloat(statsResult.rows[0].total_revenue),
        averageFee: parseFloat(statsResult.rows[0].average_fee),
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