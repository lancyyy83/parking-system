import express from 'express';
import { authenticateToken } from './authmiddleware.js';
import pool from '../db.js';

const router = express.Router();
const SEVERITY_ICONS = {
  urgent: 'bell',
  warning: 'exclamation-triangle',
  info: 'info-circle',
};
// Cleared notifications are persisted per-user in DB table `test.notifications_cleared_user`.

/**
 * GET /api/notifications
 * Returns a combined list of notifications generated from real DB queries:
 * - Upcoming reservations (starting within next 5 minutes)
 * - Parking sessions reaching >= 4 hours
 * - Unpaid tenant invoices (monthly payments)
 * - Overnight parking sessions
 */
router.get('/', authenticateToken, async (req, res) => {
  try {
    // 1) Upcoming reservations in next 5 minutes
    const reservationsQuery = `
      SELECT r.reservation_id AS id, v.plate_number, ps.space_code, r.start_at
      FROM test.reservation r
      LEFT JOIN test.vehicle v ON r.vehicle_id = v.vehicle_id
      LEFT JOIN test.parkingspace ps ON r.space_id = ps.space_id
      WHERE r.status = 'Active' AND r.start_at BETWEEN NOW() AND NOW() + INTERVAL '5 minutes'
      ORDER BY r.start_at ASC
      LIMIT 20
    `;

    const reservationsRes = await pool.query(reservationsQuery);

    // 2) Parking sessions reaching 4 hours
    const fourHoursQuery = `
      SELECT s.session_id AS id, v.plate_number, s.entry_time,
        EXTRACT(EPOCH FROM (NOW() - s.entry_time))/3600 AS hours_parked
      FROM test.parking_session s
      JOIN test.vehicle v ON s.vehicle_id = v.vehicle_id
      WHERE s.exit_time IS NULL
        AND (EXTRACT(EPOCH FROM (NOW() - s.entry_time))/3600) >= 4
      ORDER BY s.entry_time ASC
      LIMIT 50
    `;

    const fourHoursRes = await pool.query(fourHoursQuery);

    // 3) Unpaid invoices (monthly payments) — overdue or unpaid
    const unpaidInvoicesQuery = `
      SELECT i.invoice_id AS id, t.name AS tenant_name, i.billing_period, i.amount_due
      FROM test.invoice i
      JOIN test.hospital_tenant t ON i.tenant_id = t.tenant_id
      WHERE i.status = 'Unpaid'
      ORDER BY i.billing_period ASC
      LIMIT 20
    `;

    const unpaidRes = await pool.query(unpaidInvoicesQuery);

    // 4) Overnight parking sessions (entered before today or before 2 AM)
    const overnightQuery = `
      SELECT s.session_id AS id, v.plate_number, s.entry_time
      FROM test.parking_session s
      JOIN test.vehicle v ON s.vehicle_id = v.vehicle_id
      WHERE s.exit_time IS NULL
        AND (s.entry_time::date < NOW()::date OR EXTRACT(HOUR FROM s.entry_time) < 2)
      ORDER BY s.entry_time ASC
      LIMIT 50
    `;

    const contractStartQuery = `
  SELECT c.contract_id AS id, t.name AS tenant_name, c.start_date
  FROM test.tenant_contract c
  JOIN test.hospital_tenant t ON c.tenant_id = t.tenant_id
  WHERE c.start_date BETWEEN NOW() AND NOW() + INTERVAL '3 days'
  ORDER BY c.start_date ASC
  LIMIT 20
`;

    const contractStartRes = await pool.query(contractStartQuery);

    const contractEndQuery = `
  SELECT c.contract_id AS id, t.name AS tenant_name, c.end_date
  FROM test.tenant_contract c
  JOIN test.hospital_tenant t ON c.tenant_id = t.tenant_id
  WHERE c.end_date <= NOW() + INTERVAL '7 days'
  ORDER BY c.end_date ASC
  LIMIT 20
`;

    const contractEndRes = await pool.query(contractEndQuery);

    const overnightRes = await pool.query(overnightQuery);

    // Build unified notifications list
    let notifications = [];

    contractStartRes.rows.forEach(c => {
      const start = new Date(c.start_date);
      const days = Math.ceil((start.getTime() - Date.now()) / (1000 * 60 * 60 * 24));

      const title = 'Contract Starting Soon';
      const description = `The contract for ${c.tenant_name} is scheduled to begin on ${start.toLocaleDateString()}. This will take effect in ${days} day${days !== 1 ? 's' : ''}. Please ensure preparations are complete.`;

      notifications.push({
        id: `contract-start-${c.id}`,
        type: 'CONTRACT_START',
        title,
        description,
        message: description,
        icon: SEVERITY_ICONS['info'],
        action: `/contracts/${c.id}`,
        created_at: c.start_date,
        severity: 'info',
        read: false,
      });
    });

    contractEndRes.rows.forEach(c => {
      const end = new Date(c.end_date);
      const diffDays = Math.ceil((end.getTime() - Date.now()) / (1000 * 60 * 60 * 24));

      let title = '';
      let description = '';
      let severity = 'warning';

      if (diffDays < 0) {
        title = 'Contract Expired';
        description = `The contract for ${c.tenant_name} expired on ${end.toLocaleDateString()}. Immediate action is required.`;
        severity = 'urgent';
      } else {
        title = 'Contract Ending Soon';
        description = `The contract for ${c.tenant_name} will end on ${end.toLocaleDateString()}, which is in ${diffDays} day${diffDays !== 1 ? 's' : ''}. Please prepare for renewal or termination.`;
      }

      notifications.push({
        id: `contract-end-${c.id}`,
        type: 'CONTRACT_END',
        title,
        description,
        message: description,
        icon: SEVERITY_ICONS[severity],
        action: `/contracts/${c.id}`,
        created_at: c.end_date,
        severity,
        read: false,
      });
    });

    // Reservations: formal title/description
    reservationsRes.rows.forEach(r => {
      const startAt = new Date(r.start_at);
      const minutesToStart = Math.max(0, Math.ceil((startAt.getTime() - Date.now()) / 60000));
      const title = 'Upcoming Reservation';
      const description = `${r.plate_number || 'A vehicle'} is scheduled to occupy ${r.space_code || 'a parking space'} beginning ${startAt.toLocaleString()}. This reservation commences in ${minutesToStart} minute${minutesToStart !== 1 ? 's' : ''}. Please ensure the space is prepared.`;
      notifications.push({
        id: `reservation-${r.id}`,
        type: 'RESERVATION',
        title,
        description,
        message: description,
        icon: SEVERITY_ICONS['urgent'] || 'bell',
        action: `/reservations/${r.id}`,
        created_at: r.start_at,
        severity: 'urgent',
        meta: { reservationId: r.id, spaceCode: r.space_code },
        read: false,
      });
    });

    // 4-hour parking alerts: formal
    fourHoursRes.rows.forEach(s => {
      const hours = Number(s.hours_parked || 0);
      const h = Math.floor(hours);
      const m = Math.round((hours - h) * 60);
      const durationStr = `${h}h ${m}m`;
      const title = 'Extended Parking Duration';
      const description = `Vehicle ${s.plate_number} has remained in the facility for ${durationStr}, reaching or exceeding the four-hour threshold. Please verify payment status or contact the vehicle owner as appropriate.`;
      notifications.push({
        id: `4h-${s.id}`,
        type: 'PARKING_4_HOURS',
        title,
        description,
        message: description,
        icon: SEVERITY_ICONS['warning'] || 'exclamation-triangle',
        action: `/sessions/${s.id}`,
        created_at: s.entry_time,
        severity: 'warning',
        meta: { sessionId: s.id, entryTime: s.entry_time },
        read: false,
      });
    });

    // Unpaid invoices
    unpaidRes.rows.forEach(i => {
      const period = i.billing_period ? new Date(i.billing_period).toLocaleDateString() : 'the specified billing period';
      const title = 'Outstanding Invoice Notification';
      const description = `Invoice #${i.id} for ${i.tenant_name} (${period}) remains unpaid. Outstanding amount: ₱${Number(i.amount_due).toFixed(2)}. Please review the account and follow up for payment.`;
      notifications.push({
        id: `invoice-${i.id}`,
        type: 'PAYMENT_MONTHLY',
        title,
        description,
        message: description,
        icon: SEVERITY_ICONS['warning'] || 'exclamation-triangle',
        action: `/invoices/${i.id}`,
        created_at: i.billing_period || new Date().toISOString(),
        severity: 'warning',
        meta: { invoiceId: i.id, amountDue: i.amount_due },
        read: false,
      });
    });

    // Overnight parking alerts
    overnightRes.rows.forEach(o => {
      const entry = new Date(o.entry_time).toLocaleString();
      const title = 'Overnight Parking Alert';
      const description = `Vehicle ${o.plate_number} has remained on the premises since ${entry}. Please confirm authorization and apply overnight charging policy if applicable.`;
      notifications.push({
        id: `overnight-${o.id}`,
        type: 'OVERNIGHT',
        title,
        description,
        message: description,
        icon: SEVERITY_ICONS['warning'] || 'exclamation-triangle',
        action: `/sessions/${o.id}`,
        created_at: o.entry_time,
        severity: 'warning',
        meta: { sessionId: o.id },
        read: false,
      });
    });
    // Filter out cleared notifications unless client explicitly requests them
    const includeCleared = req.query.include_cleared === 'true';
    const ids = notifications.map(n => n.id);
    let clearedSet = new Set();
    if (!includeCleared && ids.length > 0) {
      const clearedRes = await pool.query(
        `SELECT id FROM test.notifications_cleared_user WHERE id = ANY($1::text[]) AND user_id = $2`,
        [ids, req.user?.id]
      );
      clearedSet = new Set(clearedRes.rows.map(r => r.id));
      notifications = notifications.filter(n => !clearedSet.has(n.id));
    }

    // Allow client-side filtering: severity, types, limit
    const severityParam = req.query.severity; // comma-separated
    const typesParam = req.query.types; // comma-separated
    const limitParam = parseInt(req.query.limit, 10) || null;

    let filtered = notifications;
    if (severityParam) {
      const severities = severityParam.split(',').map(s => s.trim().toLowerCase());
      filtered = filtered.filter(n => severities.includes((n.severity || '').toLowerCase()));
    }
    if (typesParam) {
      const types = typesParam.split(',').map(t => t.trim().toUpperCase());
      filtered = filtered.filter(n => types.includes((n.type || '').toUpperCase()));
    }
    if (limitParam && Number.isFinite(limitParam)) filtered = filtered.slice(0, limitParam);

    // Sort by created_at descending
    filtered.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());

    // Build summary counts
    const summary = { total: filtered.length, bySeverity: {}, byType: {} };
    filtered.forEach(n => {
      const sev = (n.severity || 'info').toLowerCase();
      summary.bySeverity[sev] = (summary.bySeverity[sev] || 0) + 1;
      const t = (n.type || 'OTHER').toUpperCase();
      summary.byType[t] = (summary.byType[t] || 0) + 1;
    });

    // Unread count equals visible notifications (cleared ones removed)
    const unreadCount = filtered.length;

    res.json({ notifications: filtered, unreadCount, summary });
  } catch (err) {
    console.error('GET Notifications Error:', err.message);
    res.status(500).json({ error: 'Failed to fetch notifications' });
  }
});

/**
 * GET /api/notifications/summary
 * Returns counts for all active notifications (by severity and type) without returning full list
 */
router.get('/summary', authenticateToken, async (req, res) => {
  try {
    // Reuse existing GET logic by requesting a limited list but compute counts directly
    // For simplicity, run the same queries used in the main GET to compute notifications and then summarize
    // (Could be refactored to a helper to avoid duplication if needed)
    const notifications = [];
    // Reservations
    const reservationsRes = await pool.query(`
      SELECT r.reservation_id AS id, v.plate_number, ps.space_code, r.start_at
      FROM test.reservation r
      LEFT JOIN test.vehicle v ON r.vehicle_id = v.vehicle_id
      LEFT JOIN test.parkingspace ps ON r.space_id = ps.space_id
      WHERE r.status = 'Active' AND r.start_at BETWEEN NOW() AND NOW() + INTERVAL '5 minutes'
      LIMIT 1000
    `);
    reservationsRes.rows.forEach(r => notifications.push({ id: `reservation-${r.id}`, type: 'RESERVATION', severity: 'urgent' }));

    // 4-hour
    const fourHoursRes = await pool.query(`
      SELECT s.session_id AS id, EXTRACT(EPOCH FROM (NOW() - s.entry_time))/3600 AS hours_parked
      FROM test.parking_session s
      WHERE s.exit_time IS NULL
        AND (EXTRACT(EPOCH FROM (NOW() - s.entry_time))/3600) >= 4
      LIMIT 1000
    `);
    fourHoursRes.rows.forEach(s => notifications.push({ id: `4h-${s.id}`, type: 'PARKING_4_HOURS', severity: 'warning' }));

    // Unpaid
    const unpaidRes = await pool.query(`SELECT i.invoice_id AS id FROM test.invoice i WHERE i.status = 'Unpaid' LIMIT 1000`);
    unpaidRes.rows.forEach(i => notifications.push({ id: `invoice-${i.id}`, type: 'PAYMENT_MONTHLY', severity: 'warning' }));

    // Overnight
    const overnightRes = await pool.query(`
      SELECT s.session_id AS id
      FROM test.parking_session s
      WHERE s.exit_time IS NULL
        AND (s.entry_time::date < NOW()::date OR EXTRACT(HOUR FROM s.entry_time) < 2)
      LIMIT 1000
    `);
    overnightRes.rows.forEach(o => notifications.push({ id: `overnight-${o.id}`, type: 'OVERNIGHT', severity: 'warning' }));

    // Remove cleared for this user
    const ids = notifications.map(n => n.id);
    let visible = notifications;
    if (ids.length > 0) {
      const clearedRes = await pool.query(`SELECT id FROM test.notifications_cleared_user WHERE id = ANY($1::text[]) AND user_id = $2`, [ids, req.user?.id]);
      const clearedSet = new Set(clearedRes.rows.map(r => r.id));
      visible = notifications.filter(n => !clearedSet.has(n.id));
    }

    const summary = { total: visible.length, bySeverity: {}, byType: {} };
    visible.forEach(n => {
      const sev = (n.severity || 'info').toLowerCase();
      summary.bySeverity[sev] = (summary.bySeverity[sev] || 0) + 1;
      const t = (n.type || 'OTHER').toUpperCase();
      summary.byType[t] = (summary.byType[t] || 0) + 1;
    });

    return res.json({ summary, unreadCount: visible.length });
  } catch (err) {
    console.error('GET /notifications/summary error', err.message);
    return res.status(500).json({ error: 'Failed to compute notification summary' });
  }
});

/**
 * POST /api/notifications/mark-read
 * Body: { ids: string[] }
 * Bulk mark notifications as read/cleared for the current user
 */
router.post('/mark-read', authenticateToken, async (req, res) => {
  try {
    const ids = (req.body && Array.isArray(req.body.ids) && req.body.ids) || [];
    if (ids.length === 0) return res.status(400).json({ error: 'Missing ids array' });
    await pool.query(
      `INSERT INTO test.notifications_cleared_user(id, user_id) SELECT unnest($1::text[]), $2 ON CONFLICT DO NOTHING`,
      [ids, req.user?.id]
    );
    return res.json({ ok: true, marked: ids.length });
  } catch (err) {
    console.error('POST /notifications/mark-read error', err.message);
    return res.status(500).json({ error: 'Failed to mark notifications as read' });
  }
});

/**
 * POST /api/notifications/clear
 * Body: { id: string }
 * Marks a notification as cleared (in-memory) so it won't be returned
 * by the standard GET /api/notifications unless include_cleared=true.
 */
router.post('/clear', authenticateToken, async (req, res) => {
  try {
    const { id } = req.body || {};
    if (!id) return res.status(400).json({ error: 'Missing notification id' });
    await pool.query(
      `INSERT INTO test.notifications_cleared_user(id, user_id) VALUES($1, $2) ON CONFLICT DO NOTHING`,
      [id, req.user?.id]
    );
    return res.json({ ok: true, id });
  } catch (err) {
    console.error('POST /notifications/clear error', err.message);
    return res.status(500).json({ error: 'Failed to clear notification' });
  }
});

/**
 * POST /api/notifications/restore
 * Body: { id: string }
 * Restores a previously cleared notification.
 */
router.post('/restore', authenticateToken, async (req, res) => {
  try {
    const { id } = req.body || {};
    if (!id) return res.status(400).json({ error: 'Missing notification id' });
    await pool.query(`DELETE FROM test.notifications_cleared_user WHERE id = $1 AND user_id = $2`, [id, req.user?.id]);
    return res.json({ ok: true, id });
  } catch (err) {
    console.error('POST /notifications/restore error', err.message);
    return res.status(500).json({ error: 'Failed to restore notification' });
  }
});

/**
 * POST /api/notifications/clear-all
 * Clears all notifications (in-memory).
 */
router.post('/clear-all', authenticateToken, async (req, res) => {
  try {
    // Accept optional body.ids array; otherwise compute current notifications and clear them
    const ids = (req.body && Array.isArray(req.body.ids) && req.body.ids) || [];
    let toClear = ids;
    if (toClear.length === 0) {
      // Compute current notification ids (run the same queries used in GET)
      const reservationsRes = await pool.query(`
        SELECT r.reservation_id AS id
        FROM test.reservation r
        WHERE r.status = 'Active' AND r.start_at BETWEEN NOW() AND NOW() + INTERVAL '5 minutes'
        LIMIT 1000
      `);
      const fourHoursRes = await pool.query(`
        SELECT s.session_id AS id
        FROM test.parking_session s
        WHERE s.exit_time IS NULL
          AND (EXTRACT(EPOCH FROM (NOW() - s.entry_time))/3600) >= 4
        LIMIT 1000
      `);
      const unpaidRes = await pool.query(`
        SELECT i.invoice_id AS id
        FROM test.invoice i
        WHERE i.status = 'Unpaid'
        LIMIT 1000
      `);
      const overnightRes = await pool.query(`
        SELECT s.session_id AS id
        FROM test.parking_session s
        WHERE s.exit_time IS NULL
          AND (s.entry_time::date < NOW()::date OR EXTRACT(HOUR FROM s.entry_time) < 2)
        LIMIT 1000
      `);

      const computed = [];
      reservationsRes.rows.forEach(r => computed.push(`reservation-${r.id}`));
      fourHoursRes.rows.forEach(s => computed.push(`4h-${s.id}`));
      unpaidRes.rows.forEach(i => computed.push(`invoice-${i.id}`));
      overnightRes.rows.forEach(o => computed.push(`overnight-${o.id}`));
      toClear = computed;
    }

    if (toClear.length === 0) return res.json({ ok: true, cleared: 0 });

    // Bulk insert using UNNEST and attach current user_id to each entry
    // The SELECT produces rows of (id, user_id) for insertion
    await pool.query(
      `INSERT INTO test.notifications_cleared_user(id, user_id)
         SELECT unnest($1::text[]), $2
         ON CONFLICT DO NOTHING`,
      [toClear, req.user?.id]
    );
    return res.json({ ok: true, cleared: toClear.length });
  } catch (err) {
    console.error('POST /notifications/clear-all error', err.message);
    return res.status(500).json({ error: 'Failed to clear all notifications' });
  }
});



export default router;
