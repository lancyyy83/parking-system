// Routes/vehicleTypes.js
import express from 'express';
import pool from '../db.js';
import { authenticateToken } from "./authmiddleware.js";
import { withAuditTransaction } from './dbHelper.js'; 

const router = express.Router();

// ==========================================
// GET ALL VEHICLE TYPES (No audit needed)
// ==========================================
router.get('/', authenticateToken, async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT 
                type_id,
                type_name
            FROM test.vehicle_types
            ORDER BY type_id ASC
        `);
        res.json(result.rows);
    } catch (err) {
        console.error("GET Vehicle Types Error:", err.message);
        res.status(500).json({ error: "Failed to fetch vehicle types" });
    }
});

// ==========================================
// POST - ADD NEW VEHICLE TYPE (Audited)
// ==========================================
router.post('/', authenticateToken, async (req, res) => {
    await withAuditTransaction(req, res, async (client) => {
        const { name } = req.body;

        if (!name || typeof name !== 'string' || name.trim() === '') {
            return res.status(400).json({ error: "Name is required" });
        }

        const trimmedName = name.trim();

        // 👉 PRE-CHECK: Prevent duplicate names cleanly
        const existing = await client.query(
            `SELECT 1 FROM test.vehicle_types WHERE LOWER(type_name) = LOWER($1)`, 
            [trimmedName]
        );
        if (existing.rows.length > 0) {
            return res.status(409).json({ error: "A vehicle type with this name already exists" });
        }

        const result = await client.query(`
            INSERT INTO test.vehicle_types (type_name)
            VALUES ($1)
            RETURNING type_id, type_name
        `, [trimmedName]);

        res.status(201).json(result.rows[0]);
    });
});

// ==========================================
// PATCH - UPDATE EXISTING VEHICLE TYPE (Audited)
// ==========================================
router.patch('/:id', authenticateToken, async (req, res) => {
    await withAuditTransaction(req, res, async (client) => {
        const { id } = req.params;
        const { name } = req.body;

        if (!name || typeof name !== 'string' || name.trim() === '') {
            return res.status(400).json({ error: "Name is required" });
        }

        const trimmedName = name.trim();

        // 👉 PRE-CHECK: Ensure they aren't renaming it to a name that already exists
        const existing = await client.query(
            `SELECT 1 FROM test.vehicle_types WHERE LOWER(type_name) = LOWER($1) AND type_id != $2`, 
            [trimmedName, id]
        );
        if (existing.rows.length > 0) {
            return res.status(409).json({ error: "A vehicle type with this name already exists" });
        }

        const result = await client.query(`
            UPDATE test.vehicle_types
            SET type_name = $1
            WHERE type_id = $2
            RETURNING type_id, type_name
        `, [trimmedName, id]);

        if (result.rows.length === 0) {
            return res.status(404).json({ error: "Vehicle type not found" });
        }

        res.json(result.rows[0]);
    });
});

// ==========================================
// DELETE - REMOVE A VEHICLE TYPE (Audited)
// ==========================================
router.delete('/:id', authenticateToken, async (req, res) => {
    await withAuditTransaction(req, res, async (client) => {
        const { id } = req.params;

        // 👉 SAFETY CHECK: Prevent deleting a type if cars are currently using it
        const vehiclesUsing = await client.query(`SELECT 1 FROM test.vehicle WHERE type_id = $1 LIMIT 1`, [id]);
        if (vehiclesUsing.rows.length > 0) {
            return res.status(400).json({ 
                error: "Cannot delete this vehicle type because it is currently assigned to existing vehicles." 
            });
        }

        const result = await client.query(`
            DELETE FROM test.vehicle_types
            WHERE type_id = $1 RETURNING type_id
        `, [id]);

        if (result.rows.length === 0) {
            return res.status(404).json({ error: "Vehicle type not found" });
        }

        res.json({ success: true });
    });
});

export default router;