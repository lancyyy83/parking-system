import express from 'express';
import { authenticateToken } from './authmiddleware.js';
import pool from '../db.js';

const router = express.Router();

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

    const overnightRes = await pool.query(overnightQuery);

    // Build unified notifications list
    const notifications = [];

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
        created_at: o.entry_time,
        severity: 'warning',
        meta: { sessionId: o.id },
        read: false,
      });
    });

    // Optionally sort by created_at descending
    notifications.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());

    res.json({ notifications });
  } catch (err) {
    console.error('GET Notifications Error:', err.message);
    res.status(500).json({ error: 'Failed to fetch notifications' });
  }
});

export default router;
