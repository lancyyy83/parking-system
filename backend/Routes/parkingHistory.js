import express from 'express';
import pool from '../db.js';

const router = express.Router();

// ==========================================
// GET /api/parking-history/months
// ==========================================
router.get('/months', async (req, res) => {
  try {
    const query = `
      SELECT DISTINCT TO_CHAR(entry_time, 'YYYY-MM') AS month_value,
                      TO_CHAR(entry_time, 'Mon YYYY') AS month_label
      FROM test.parking_session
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

// ==========================================
// GET /api/parking-history/session-slot
// ==========================================
router.get('/session-slot', async (req, res) => {
  const { session_id } = req.query;

  if (!session_id) {
    return res.status(400).json({ error: 'Missing session_id' });
  }

  try {
    // This is now much simpler because space_id is directly on the session table!
    const query = `
      SELECT s.space_code AS slot
      FROM test.parking_session ps
      LEFT JOIN test.parkingspace s ON ps.space_id = s.space_id
      WHERE ps.session_id = $1
      LIMIT 1
    `;
    const result = await pool.query(query, [session_id]);

    if (result.rows.length === 0 || !result.rows[0].slot) {
      return res.json({ slot: null });
    }

    res.json({ slot: result.rows[0].slot });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// ==========================================
// GET /api/parking-history/ (Main Table Data)
// ==========================================
router.get('/', async (req, res) => {
  try {
    let {
      page = '1',
      limit = '10',
      plate,
      vehicle_type,
      monthFilter,
      sort_by = 'entry_time',
      sort_order = 'desc',
    } = req.query;

    const pageNum = Math.max(1, parseInt(page, 10));
    const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10)));
    const offset = (pageNum - 1) * limitNum;

    // Map frontend sort keys to database columns
    const sortMapping = {
      'entry_time': 'ps.entry_time',
      'exit_time': 'ps.exit_time',
      'duration_minutes': 'duration_minutes',
      'total_fee': 'ps.total_fee',
      'plate_number': 'v.plate_number',
      'vehicle_type': 'vt.type_name',
      'status': 'ps.status',
    };

    const sortColumn = sortMapping[sort_by] || 'ps.entry_time';
    const sortDirection = sort_order.toLowerCase() === 'asc' ? 'ASC' : 'DESC';

    // Build the core FROM and WHERE clauses to be shared by all 3 queries
    const baseFrom = `
      FROM test.parking_session ps
      LEFT JOIN test.vehicle v ON ps.vehicle_id = v.vehicle_id
      LEFT JOIN test.vehicle_types vt ON v.type_id = vt.type_id
      LEFT JOIN test.rates r ON vt.type_id = r.type_id
      LEFT JOIN test.parkingspace s ON ps.space_id = s.space_id
    `;
    
    let baseWhere = 'WHERE 1=1';
    const params = [];
    let paramIndex = 1;

    // Plate filter
    if (plate && String(plate).trim()) {
      params.push(`%${String(plate).trim()}%`);
      baseWhere += ` AND v.plate_number ILIKE $${paramIndex++}`;
    }

    // Vehicle type filter
    if (vehicle_type && vehicle_type !== 'All Types' && String(vehicle_type).trim()) {
      params.push(String(vehicle_type).trim());
      baseWhere += ` AND vt.type_name = $${paramIndex++}`;
    }

    // Month filter (e.g. "2026-03")
    if (monthFilter && monthFilter !== 'All Time' && /^\d{4}-\d{2}$/.test(monthFilter)) {
      const [year, month] = monthFilter.split('-').map(Number);
      baseWhere += ` AND EXTRACT(YEAR FROM ps.entry_time) = $${paramIndex++}`;
      params.push(year);
      baseWhere += ` AND EXTRACT(MONTH FROM ps.entry_time) = $${paramIndex++}`;
      params.push(month);
    }

    // ────────────────────────────────────────────────
    // 1. Count total matching rows
    // ────────────────────────────────────────────────
    const countQuery = `SELECT COUNT(*) ${baseFrom} ${baseWhere}`;
    const countResult = await pool.query(countQuery, params);
    const total = parseInt(countResult.rows[0].count, 10);

    // ────────────────────────────────────────────────
    // 2. Paginated data
    // ────────────────────────────────────────────────
    const dataQuery = `
    SELECT
      ps.session_id,
      ps.entry_time,
      ps.exit_time,
      ps.total_fee,
      ps.status,
      v.plate_number,
      vt.type_name AS vehicle_type,
      s.space_code AS slot,

      -- ✅ ADD THESE
      r.base_rate,
      r.hourly_rate,
      r.grace_period_minutes,
      r.overnight_rate,

      EXTRACT(EPOCH FROM (COALESCE(ps.exit_time, CURRENT_TIMESTAMP) - ps.entry_time)) / 60 AS duration_minutes
      ${baseFrom}
      ${baseWhere}
      ORDER BY ${sortColumn} ${sortDirection}
      LIMIT $${paramIndex++} OFFSET $${paramIndex++}
    `;
    const dataParams = [...params, limitNum, offset];
    const result = await pool.query(dataQuery, dataParams);

    // ────────────────────────────────────────────────
    // 3. Full aggregates (revenue + average across ALL filtered rows)
    // ────────────────────────────────────────────────
    const statsQuery = `
      SELECT 
        COALESCE(SUM(ps.total_fee), 0) AS total_revenue,
        CASE WHEN COUNT(*) > 0 THEN COALESCE(SUM(ps.total_fee), 0)::numeric / COUNT(*) ELSE 0 END AS average_fee
      ${baseFrom}
      ${baseWhere}
    `;
    const statsResult = await pool.query(statsQuery, params);

    // Send Response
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