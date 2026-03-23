import express from 'express';
import pool from '../db.js';

const router = express.Router();

/**
 * Handles automatic entry detection from the Python AI.
 */
router.post('/entry', async (req, res) => {
    // We default to 'Car' if the AI doesn't pass a vehicle type
    const { plateNumber, vehicleType = 'Car' } = req.body || {};

    if (!plateNumber) {
        return res.status(400).json({ error: 'No plate detected' });
    }

    const client = await pool.connect();

    try {
        await client.query('BEGIN');

        // 1. Resolve the Vehicle Type ID (Matches against test.vehicle_types)
        const typeRes = await client.query(
            'SELECT type_id FROM test.vehicle_types WHERE LOWER(type_name) = LOWER($1)', 
            [vehicleType]
        );
        // Fallback to 1 (usually Motorcycle or Car depending on your DB) if not found
        const typeId = typeRes.rows[0]?.type_id || 1; 

        // 2. UPSERT Vehicle (Insert if new, do nothing if it exists)
        const vehicleUpsert = await client.query(`
            INSERT INTO test.vehicle (plate_number, type_id, brand, model)
            VALUES ($1, $2, 'Unknown', 'Unknown')
            ON CONFLICT (plate_number) 
            DO UPDATE SET plate_number = EXCLUDED.plate_number
            RETURNING vehicle_id
        `, [plateNumber.toUpperCase(), typeId]);

        const vehicleId = vehicleUpsert.rows[0].vehicle_id;

        // 3. Log the Entry into test.parking_session
        // Note: space_id is null initially because the AI at the gate doesn't know where it will park yet
        const entryResult = await client.query(
            `INSERT INTO test.parking_session (vehicle_id, status) 
             VALUES ($1, 'Active') 
             RETURNING session_id, entry_time`,
            [vehicleId]
        );

        await client.query('COMMIT');

        res.status(201).json({
            success: true,
            plate: plateNumber.toUpperCase(),
            event: entryResult.rows[0]
        });

    } catch (err) {
        await client.query('ROLLBACK');
        console.error('AI Entry Error:', err);
        res.status(500).json({ error: 'Database error', details: err.message });
    } finally {
        client.release();
    }
});

/**
 * Fetches recent AI gate activity for a dashboard widget
 */
router.get('/activity', async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT 
                ps.session_id, 
                ps.entry_time AS occurred_at, 
                v.plate_number, 
                'Entry' as event_type
            FROM test.parking_session ps
            JOIN test.vehicle v ON ps.vehicle_id = v.vehicle_id
            ORDER BY ps.entry_time DESC
            LIMIT 10
        `);
        res.json(result.rows);
    } catch (err) {
        console.error("Activity fetch error:", err.message);
        res.status(500).json({ error: 'Database error' });
    }
});

export default router;