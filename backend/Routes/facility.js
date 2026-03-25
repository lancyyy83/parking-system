import express from 'express';
import pool from '../db.js';
import { authenticateToken } from './authmiddleware.js';

const router = express.Router();

// =======================
// PARKING LOTS
// =======================
router.get('/lots', authenticateToken, async (req, res) => {
    try {
        const result = await pool.query(`SELECT lot_id, name, capacity FROM test.parkinglot ORDER BY lot_id ASC`);
        res.json({ success: true, data: result.rows });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});

router.post('/lots', authenticateToken, async (req, res) => {
    const { name, capacity } = req.body;
    try {
        await pool.query(`INSERT INTO test.parkinglot (name, capacity) VALUES ($1, $2)`, [name, capacity]);
        res.status(201).json({ success: true });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});

router.put('/lots/:id', authenticateToken, async (req, res) => {
    const { name, capacity } = req.body;
    try {
        await pool.query(`UPDATE test.parkinglot SET name = $1, capacity = $2 WHERE lot_id = $3`, [name, capacity, req.params.id]);
        res.json({ success: true });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});

// =======================
// PARKING ZONES
// =======================
router.get('/zones', authenticateToken, async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT z.zone_id, z.lot_id, z.name, z.color_code, l.name as lot_name 
            FROM test.parking_zone z 
            JOIN test.parkinglot l ON z.lot_id = l.lot_id 
            ORDER BY z.lot_id, z.zone_id ASC
        `);
        res.json({ success: true, data: result.rows });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});

router.post('/zones', authenticateToken, async (req, res) => {
    const { lot_id, name, color_code } = req.body;
    try {
        await pool.query(`INSERT INTO test.parking_zone (lot_id, name, color_code) VALUES ($1, $2, $3)`, [lot_id, name, color_code]);
        res.status(201).json({ success: true });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});
router.put('/zones/:id', authenticateToken, async (req, res) => {
    const { lot_id, name, color_code } = req.body;
    try {
        await pool.query(`UPDATE test.parking_zone SET lot_id = $1, name = $2, color_code = $3 WHERE zone_id = $4`, [lot_id, name, color_code, req.params.id]);
        res.json({ success: true });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});

// =======================
// PARKING SPACES
// =======================
router.get('/spaces', authenticateToken, async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT s.space_id, s.zone_id, s.space_code, s.space_type, s.status, z.name as zone_name
            FROM test.parkingspace s
            LEFT JOIN test.parking_zone z ON s.zone_id = z.zone_id
            ORDER BY s.space_code ASC
        `);
        res.json({ success: true, data: result.rows });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});

router.post('/spaces', authenticateToken, async (req, res) => {
    const { lot_id, zone_id, space_code, space_type } = req.body;
    try {
        await pool.query(`
            INSERT INTO test.parkingspace (lot_id, zone_id, space_code, space_type, status) 
            VALUES ($1, $2, $3, $4, 'Available')
        `, [lot_id, zone_id, space_code, space_type]);
        res.status(201).json({ success: true });
    } catch (err) {
        // Handle constraint collision (e.g. duplicate space code)
        if (err.code === '23505') {
            return res.status(400).json({ success: false, message: "A space with this code already exists in this lot." });
        }
        res.status(500).json({ success: false, message: err.message });
    }
});
router.put('/spaces/:id', authenticateToken, async (req, res) => {
    const { lot_id, zone_id, space_code, space_type, dedicated_vehicle_type_id } = req.body;
    try {
        await pool.query(`
            UPDATE test.parkingspace 
            SET lot_id = $1, zone_id = $2, space_code = $3, space_type = $4, dedicated_vehicle_type_id = $5 
            WHERE space_id = $6
        `, [lot_id, zone_id, space_code, space_type, dedicated_vehicle_type_id || null, req.params.id]);
        res.json({ success: true });
    } catch (err) {
        if (err.code === '23505') return res.status(400).json({ success: false, message: "A space with this code already exists in this lot." });
        res.status(500).json({ success: false, message: err.message });
    }
});
/**
 * POST /api/facility/bulk-generate
 * Takes a Lot Name, Zones, and Space Rules to generate the whole hierarchy at once.
 */
router.post('/bulk-generate', authenticateToken, async (req, res) => {
    const { lot_name, capacity, zones } = req.body;
    
    const client = await pool.connect();
    try {
        await client.query('BEGIN');

        // 1. Create the Lot
        const lotRes = await client.query(
            `INSERT INTO test.parkinglot (name, capacity) VALUES ($1, $2) RETURNING lot_id`,
            [lot_name, capacity]
        );
        const newLotId = lotRes.rows[0].lot_id;

        // 2. Loop through Zones
        for (const zone of zones) {
            const zoneRes = await client.query(
                `INSERT INTO test.parking_zone (lot_id, name, color_code) VALUES ($1, $2, $3) RETURNING zone_id`,
                [newLotId, zone.name, zone.color_code]
            );
            const newZoneId = zoneRes.rows[0].zone_id;

            // 3. Generate Spaces based on rules
            let spaceCounter = 1;
            for (const rule of zone.rules) {
                for (let i = 0; i < rule.count; i++) {
                    const spaceCode = `${zone.prefix}-${String(spaceCounter).padStart(2, '0')}`;
                    
                    await client.query(`
                        INSERT INTO test.parkingspace (lot_id, zone_id, space_code, space_type, dedicated_vehicle_type_id, status) 
                            VALUES ($1, $2, $3, $4, $5, 'Available')
                        `, [newLotId, newZoneId, spaceCode, rule.type, rule.dedicated_vehicle_type_id || null]);
                    
                    spaceCounter++;
                }
            }
        }

        await client.query('COMMIT');
        res.status(201).json({ success: true, message: 'Facility completely generated.' });

    } catch (err) {
        await client.query('ROLLBACK');
        console.error("Bulk Generate Error:", err);
        res.status(500).json({ success: false, message: `Database error: ${err.message}` });
    } finally {
        client.release();
    }
});
// =======================
// AUTO-APPEND SPACES
// =======================
router.post('/spaces/bulk-append', authenticateToken, async (req, res) => {
    const { lot_id, zone_id, prefix, start_number, count, space_type, dedicated_vehicle_type_id } = req.body;

    if (!lot_id || !zone_id || !prefix || !count) {
        return res.status(400).json({ success: false, message: "Missing required fields." });
    }

    const client = await pool.connect();
    try {
        await client.query('BEGIN');
        const lotRes = await client.query('SELECT capacity FROM test.parkinglot WHERE lot_id = $1', [lot_id]);
        const spaceRes = await client.query(`
            SELECT COUNT(*) FROM test.parkingspace s 
            JOIN test.parking_zone z ON s.zone_id = z.zone_id 
            WHERE z.lot_id = $1
        `, [lot_id]);
        
        const capacity = lotRes.rows[0].capacity;
        const currentCount = parseInt(spaceRes.rows[0].count);

        if (currentCount + Number(count) > capacity) {
            await client.query('ROLLBACK');
            return res.status(400).json({ success: false, message: `Action denied: You cannot exceed the lot capacity of ${capacity}.` });
        }
        let addedCount = 0;

        for (let i = 0; i < count; i++) {
            // Generates "N-51", "N-52", etc.
            const spaceCode = `${prefix}${String(Number(start_number) + i).padStart(2, '0')}`;
            
            // ON CONFLICT DO NOTHING ensures that if N-51 already exists, it skips it safely instead of crashing
            const insertRes = await client.query(`
                INSERT INTO test.parkingspace (lot_id, zone_id, space_code, space_type, dedicated_vehicle_type_id, status) 
                VALUES ($1, $2, $3, $4, $5, 'Available')
                ON CONFLICT (lot_id, space_code) DO NOTHING
            `, [lot_id, zone_id, spaceCode, space_type, dedicated_vehicle_type_id || null]);

            if (insertRes.rowCount > 0) addedCount++;
        }

        await client.query('COMMIT');
        res.status(201).json({ 
            success: true, 
            message: `Successfully generated ${addedCount} new spaces.` 
        });

    } catch (err) {
        await client.query('ROLLBACK');
        console.error("Bulk Append Error:", err);
        res.status(500).json({ success: false, message: err.message });
    } finally {
        client.release();
    }
});

// GET all vehicle types
router.get('/vehicle-types', authenticateToken, async (req, res) => {
    try {
        const result = await pool.query('SELECT * FROM test.vehicle_types ORDER BY type_name ASC');
        res.json({ success: true, data: result.rows });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});
export default router;