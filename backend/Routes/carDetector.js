import express from 'express';
import pool from '../db.js'; // Ensure path is correct

const router = express.Router();

/**
 * POST /api/ai/entry 
 * Receives the plate from Python and logs it to Postgres
 */
router.post('/entry', async (req, res) => {
    const { plateNumber, vehicleType = 'Car' } = req.body || {};

    if (!plateNumber) {
        return res.status(400).json({ error: 'No plate detected' });
    }

    const client = await pool.connect();

    try {
        await client.query('BEGIN');

        // 1. Resolve Vehicle Type
        const typeRes = await client.query(
            'SELECT type_id FROM test.vehicle_types WHERE LOWER(type_name) = LOWER($1)', 
            [vehicleType]
        );
        const typeId = typeRes.rows[0]?.type_id || 1; 

        // 2. UPSERT Vehicle
        const vehicleUpsert = await client.query(`
            INSERT INTO test.vehicle (plate_number, type_id, brand, model)
            VALUES ($1, $2, 'Unknown', 'Unknown')
            ON CONFLICT (plate_number) DO UPDATE SET plate_number = EXCLUDED.plate_number
            RETURNING vehicle_id
        `, [plateNumber.toUpperCase(), typeId]);

        const vehicleId = vehicleUpsert.rows[0].vehicle_id;

        // 3. Prevent Duplicates (Don't create a new session if they are already Active)
        const activeCheck = await client.query(
            "SELECT session_id FROM test.parking_session WHERE vehicle_id = $1 AND status = 'Active'",
            [vehicleId]
        );

        if (activeCheck.rows.length > 0) {
            await client.query('COMMIT');
            return res.status(200).json({ 
                success: true, 
                message: 'Vehicle already has an active session',
                session_id: activeCheck.rows[0].session_id 
            });
        }

        // 4. Log the Entry Session
        const entryResult = await client.query(
            `INSERT INTO test.parking_session (vehicle_id, status, entry_time) 
             VALUES ($1, 'Active', CURRENT_TIMESTAMP) 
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
 * GET /api/ai/activity
 * Fetches recent AI gate activity for the React frontend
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