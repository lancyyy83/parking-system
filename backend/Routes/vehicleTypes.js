// Routes/vehicleTypes.js
import express from 'express';
import pool from '../db.js';
import { authenticateToken } from "./authmiddleware.js";

const router = express.Router();

// GET all vehicle types
router.get('/', authenticateToken, async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT 
                type_id AS "type_id",
                name AS "type_name"
            FROM test.vehicle_types
            ORDER BY type_id ASC
        `);
        res.json(result.rows);
    } catch (err) {
        console.error("GET Vehicle Types Error:", err.message);
        res.status(500).json({ error: "Failed to fetch vehicle types" });
    }
});


// POST - Add new vehicle type
router.post('/', authenticateToken, async (req, res) => {
    try {
        const { name } = req.body;

        if (!name || typeof name !== 'string' || name.trim() === '') {
            return res.status(400).json({ error: "Name is required" });
        }

        const trimmedName = name.trim();

        // ✅ Use type_name to match your actual table column
        const result = await pool.query(`
            INSERT INTO test.vehicle_types (type_name)
            VALUES ($1)
            RETURNING type_id, type_name
        `, [trimmedName]);

        res.status(201).json(result.rows[0]);

    } catch (err) {
        console.error("POST Vehicle Type Error:", err.message);

        if (err.code === '23505') {
            return res.status(409).json({
                error: "A vehicle type with this name already exists"
            });
        }

        res.status(500).json({
            error: "Failed to create vehicle type",
            details: err.message
        });
    }
});

// PATCH - Update existing vehicle type
router.patch('/:id', authenticateToken, async (req, res) => {
    try {
        const { id } = req.params;
        const { name } = req.body;

        const result = await pool.query(`
            UPDATE test.vehicle_types
            SET type_name = $1
            WHERE type_id = $2
            RETURNING type_id, type_name
        `, [name, id]);

        res.json(result.rows[0]);

    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// DELETE - Remove a vehicle type
router.delete('/:id', authenticateToken, async (req, res) => {
    try {
        const { id } = req.params;

        await pool.query(`
            DELETE FROM test.vehicle_types
            WHERE type_id = $1
        `, [id]);

        res.json({ success: true });

    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

export default router;