import express from 'express';
import pool from '../db.js';
import { randomUUID as uuidv4 } from 'crypto';
// import { authenticateToken } from "./authmiddleware.js"; // Optional for AI if you want to protect the route

const router = express.Router();

/**
 * Handles automatic entry detection from the Python AI.
 * No authenticateToken here because the AI script usually runs as a service.
 */
router.post('/entry', async (req, res) => {
    const { plateNumber } = req.body || {};

    if (!plateNumber) {
        return res.status(400).json({ error: 'No plate detected' });
    }

    const client = await pool.connect();

    try {
        await client.query('BEGIN');

        // 1. Check if vehicle exists (public.vehicle)
        let vehicleResult = await client.query(
            'SELECT vehicle_id FROM public.vehicle WHERE plate_number = $1',
            [plateNumber.toUpperCase()]
        );

        let vehicleId;

        // 2. Auto-Register if it's a new vehicle (Automation over manual typing)
        if (vehicleResult.rows.length === 0) {
            const newVehicle = await client.query(
                `INSERT INTO public.vehicle (plate_number, brand, model, vehicle_type) 
                 VALUES ($1, 'Unknown', 'Unknown', 'Car') 
                 RETURNING vehicle_id`,
                [plateNumber.toUpperCase()]
            );
            vehicleId = newVehicle.rows[0].vehicle_id;
        } else {
            vehicleId = vehicleResult.rows[0].vehicle_id;
        }

        // 3. Log the Entry in public.checkinevent
        const entryResult = await client.query(
            `INSERT INTO public.checkinevent (vehicle_id, event_type, occurred_at, session_id) 
             VALUES ($1, 'Entry', NOW(), $2) 
             RETURNING checkin_id, occurred_at`,
            [vehicleId, uuidv4()]
        );

        await client.query('COMMIT');

        res.status(201).json({
            success: true,
            plate: plateNumber,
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
 * Fetches recent activity (Optional: for your dashboard)
 */
router.get('/activity', async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT ce.*, v.plate_number 
            FROM public.checkinevent ce
            JOIN public.vehicle v ON ce.vehicle_id = v.vehicle_id
            ORDER BY ce.occurred_at DESC
            LIMIT 10
        `);
        res.json(result.rows);
    } catch (err) {
        res.status(500).json({ error: 'Database error' });
    }
});

export default router;