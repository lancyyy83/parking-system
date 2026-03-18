import express from 'express';
import pool from '../db.js';
import { randomUUID } from 'crypto';
import { authenticateToken } from "./authmiddleware.js"; 

const router = express.Router();

/**
 * 1. VEHICLES
 */
router.get('/vehicles', authenticateToken, async (req, res) => {
  const { plate } = req.query;
  try {
    if (plate) {
      const result = await pool.query('SELECT * FROM vehicle WHERE plate_number = $1', [plate]);
      return res.json(result.rows);
    }
    const result = await pool.query('SELECT * FROM vehicle ORDER BY plate_number');
    res.json(result.rows);
  } catch (err) {
    console.error('Error fetching vehicles:', err);
    res.status(500).json({ error: 'Failed to fetch vehicles' });
  }
});

/**
 * POST /entry
 * Lightweight endpoint to create an Entry event with a generated session_id.
 */
router.post('/entry', authenticateToken, async (req, res) => {
  const { vehicle_id, space_id } = req.body;
  if (!vehicle_id || !space_id) return res.status(400).json({ error: 'vehicle_id and space_id are required' });

  const userId = req.user?.user_id || req.user?.id; 

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    
    if (userId) {
        await client.query(`SET LOCAL myapp.current_user_id = '${userId}'`);
    }

    const sessionId = randomUUID();

    await client.query(
      'INSERT INTO checkinevent (reservation_id, vehicle_id, event_type, occurred_at, space_id, session_id) VALUES ($1,$2,$3,NOW(),$4,$5)',
      [null, vehicle_id, 'Entry', space_id, sessionId]
    );

    await client.query('UPDATE parkingspace SET status = $1 WHERE space_id = $2', ['Occupied', space_id]);

    await client.query('COMMIT');
    res.status(201).json({ success: true, session_id: sessionId });
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Entry endpoint error:', err);
    res.status(500).json({ error: 'Failed to create entry' });
  } finally {
    client.release();
  }
});

/**
 * 2. PARKING LOTS
 */
router.get('/parkinglots', authenticateToken, async (req, res) => {
  try {
    const lots = await pool.query('SELECT * FROM parkinglot ORDER BY lot_id');
    const spaces = await pool.query('SELECT * FROM parkingspace ORDER BY space_id');

    const lotsWithSpaces = lots.rows.map((lot) => ({
      ...lot,
      spaces: spaces.rows.filter(s => String(s.lot_id) === String(lot.lot_id)),
    }));

    res.json(lotsWithSpaces);
  } catch (err) {
    console.error('Error fetching lots:', err);
    res.status(500).json({ error: 'Failed to fetch parking lots' });
  }
});

/**
 * 3. PARKING SPACES
 */
router.get('/parkingspaces', authenticateToken, async (req, res) => {
  const { available, space_type } = req.query;
  try {
    let sql = 'SELECT * FROM parkingspace';
    const clauses = [];
    const params = [];

    if (available === 'true') {
      clauses.push(`status = $${params.length + 1}`);
      params.push('Available');
    }
    if (space_type) {
      clauses.push(`space_type = $${params.length + 1}`);
      params.push(space_type);
    }
    
    if (clauses.length) sql += ' WHERE ' + clauses.join(' AND ');
    sql += ' ORDER BY space_id';

    const result = await pool.query(sql, params);
    res.json(result.rows);
  } catch (err) {
    console.error('Error fetching spaces:', err);
    res.status(500).json({ error: 'Failed to fetch parkingspaces' });
  }
});

/**
 * 4. UPDATE SPACE STATUS
 */
router.patch('/parkingspace/:id', authenticateToken, async (req, res) => {
  const { id } = req.params;
  const { status } = req.body;

  if (!status) {
    return res.status(400).json({ error: 'Status is required' });
  }

  try {
    const result = await pool.query(
      'UPDATE parkingspace SET status = $1 WHERE space_id = $2 RETURNING *',
      [status, id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Space not found' });
    }

    res.json(result.rows[0]);
  } catch (err) {
    console.error('PATCH error:', err);
    res.status(500).json({ error: 'Database update failed' });
  }
});

/**
 * 5. CHECK-IN EVENT (Transaction with Strict Validation)
 */
router.post('/checkinevent', authenticateToken, async (req, res) => {
  const { vehicle, space_id, event_type, reservation_id } = req.body; 

  if (!vehicle?.plate_number || !space_id) {
    return res.status(400).json({ error: 'Missing required fields: plate_number and space_id' });
  }

  const userId = req.user?.user_id || req.user?.id;

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    if (userId) {
        await client.query(`SET LOCAL myapp.current_user_id = '${userId}'`);
    }

    // 1. GET SLOT STATUS AND ALLOWED TYPE
    const spaceCheck = await client.query(
      `SELECT ps.status, pl.vehicle_type AS allowed_type 
       FROM public.parkingspace ps
       JOIN public.parkinglot pl ON ps.lot_id = pl.lot_id
       WHERE ps.space_id = $1`,
      [space_id]
    );

    if (spaceCheck.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'Parking space not found.' });
    }

    const { status, allowed_type } = spaceCheck.rows[0];

    // Allow check-in if space is Available OR if it's Reserved specifically for this transaction
    if (status !== 'Available' && !(status === 'Reserved' && reservation_id)) {
      await client.query('ROLLBACK');
      return res.status(400).json({ error: `You cannot park here. Space is already ${status.toLowerCase()}.` });
    }

    // 2. FIND TRUE VEHICLE TYPE FROM DB OR CREATE NEW
    const vehicleRes = await client.query('SELECT vehicle_id, vehicle_type FROM public.vehicle WHERE plate_number = $1', [vehicle.plate_number]);
    
    let vehicle_id;
    let actualVehicleType;

    if (vehicleRes.rows.length > 0) {
      vehicle_id = vehicleRes.rows[0].vehicle_id;
      actualVehicleType = vehicleRes.rows[0].vehicle_type;

      // Double Parking Check
      const activeCheck = await client.query(
        `SELECT checkin_id FROM public.checkinevent e1
         WHERE vehicle_id = $1 AND event_type = 'Entry' 
         AND NOT EXISTS (SELECT 1 FROM public.checkinevent e2 WHERE e2.session_id = e1.session_id AND e2.event_type = 'Exit')`,
        [vehicle_id]
      );

      if (activeCheck.rows.length > 0) {
        await client.query('ROLLBACK');
        return res.status(400).json({ error: `Action Denied: Vehicle ${vehicle.plate_number} is already parked inside.` });
      }

      // Optional: Update existing vehicle details if they changed
      await client.query(
          `UPDATE public.vehicle SET brand = COALESCE($1, brand), model = COALESCE($2, model), color = COALESCE($3, color) WHERE vehicle_id = $4`,
          [vehicle.brand || null, vehicle.model || null, vehicle.color || null, vehicle_id]
      );

    } else {
      actualVehicleType = vehicle.vehicle_type || 'Car';
      
      const insertV = await client.query(
        'INSERT INTO public.vehicle (plate_number, brand, model, color, vehicle_type) VALUES ($1,$2,$3,$4,$5) RETURNING vehicle_id',
        [vehicle.plate_number, vehicle.brand || '', vehicle.model || '', vehicle.color || null, actualVehicleType]
      );
      vehicle_id = insertV.rows[0].vehicle_id;
    }

    // 3. STRICT TYPE VALIDATION
    const normalizedAllowed = String(allowed_type).trim().toLowerCase();
    const normalizedInput = String(actualVehicleType).trim().toLowerCase();

    if (normalizedAllowed !== normalizedInput) {
      await client.query('ROLLBACK');
      return res.status(400).json({ 
        error: `Access Denied: You cannot park a ${actualVehicleType} in a zone restricted to ${allowed_type}s.` 
      });
    }

    // 4. EXECUTE CHECK-IN
    const sessionId = randomUUID();
    await client.query(
      `INSERT INTO public.checkinevent (reservation_id, vehicle_id, event_type, occurred_at, space_id, session_id) 
       VALUES ($1, $2, 'Entry', NOW(), $3, $4)`,
      [reservation_id ?? null, vehicle_id, space_id, sessionId]
    );

    // 5. PROCESS RESERVATION
    if (reservation_id != null) {
      await client.query(
        `UPDATE public.reservation SET status = 'CheckedIn' WHERE reservation_id = $1`,
        [reservation_id]
      );
    }

    // 6. FINALIZE SLOT STATUS
    await client.query('UPDATE public.parkingspace SET status = $1 WHERE space_id = $2', ['Occupied', space_id]);

    await client.query('COMMIT');
    res.status(201).json({ success: true, session_id: sessionId });

  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Check-in error:', err);
    res.status(500).json({ error: err.message || 'Server error during check-in.' });
  } finally {
    client.release();
  }
});

/**
 * AI-BRIDGE: Handles Automatic Plate Detection
 * This connects your Python AI to your existing Check-in logic.
 */
router.post('/ai-entry', async (req, res) => {
    const { plateNumber } = req.body;

    if (!plateNumber) return res.status(400).json({ error: 'No plate detected' });

    const client = await pool.connect();
    try {
        await client.query('BEGIN');

        // 1. Find an available space automatically (e.g., the first 'General' Car space)
        const spaceQuery = await client.query(
            `SELECT space_id FROM public.parkingspace 
             WHERE status = 'Available' AND space_type = 'General' 
             LIMIT 1`
        );

        if (spaceQuery.rows.length === 0) {
            return res.status(404).json({ error: 'Parking Lot is Full!' });
        }
        const space_id = spaceQuery.rows[0].space_id;

        // 2. We "Mock" a request object to reuse your existing /checkinevent logic
        // Alternatively, you can redirect the data to your check-in function.
        // For now, let's process the AI entry directly:
        
        let vehicleResult = await client.query(
            'SELECT vehicle_id FROM public.vehicle WHERE plate_number = $1',
            [plateNumber.toUpperCase()]
        );

        let vehicle_id;
        if (vehicleResult.rows.length === 0) {
            const newVehicle = await client.query(
                `INSERT INTO public.vehicle (plate_number, brand, model, vehicle_type) 
                 VALUES ($1, 'AI-Detected', 'Unknown', 'Car') RETURNING vehicle_id`,
                [plateNumber.toUpperCase()]
            );
            vehicle_id = newVehicle.rows[0].vehicle_id;
        } else {
            vehicle_id = vehicleResult.rows[0].vehicle_id;
        }

        // 3. Create the event and update space (Mirroring your /entry logic)
        const sessionId = randomUUID();
        await client.query(
            `INSERT INTO public.checkinevent (vehicle_id, event_type, occurred_at, space_id, session_id) 
             VALUES ($1, 'Entry', NOW(), $2, $3)`,
            [vehicle_id, space_id, sessionId]
        );

        await client.query('UPDATE parkingspace SET status = $1 WHERE space_id = $2', ['Occupied', space_id]);

        await client.query('COMMIT');
        console.log(`[AI] Automated Check-in: ${plateNumber} @ Space ${space_id}`);
        res.status(201).json({ success: true, plate: plateNumber, space: space_id });

    } catch (err) {
        await client.query('ROLLBACK');
        console.error('AI Bridge Error:', err);
        res.status(500).json({ error: 'AI automation failed' });
    } finally {
        client.release();
    }
});

// --- GET ACTIVE SESSIONS FOR PARKING MAP ---
router.get('/parking/active-sessions', async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT 
          ps.space_code AS slot,
          v.plate_number AS "plateNumber",
          v.vehicle_type AS "vehicleType",
          v.brand,
          v.model,
          v.color,
          ce.occurred_at AS "entryTime",
          r.name AS "driver_name"
      FROM parkingspace ps
      JOIN checkinevent ce ON ps.space_id = ce.space_id
      JOIN vehicle v ON ce.vehicle_id = v.vehicle_id
      LEFT JOIN reservation r ON ce.reservation_id = r.reservation_id
      WHERE LOWER(ps.status) = 'occupied' 
        AND ce.event_type = 'Entry'
        AND ce.checkin_id = (
            SELECT MAX(checkin_id) FROM checkinevent WHERE space_id = ps.space_id AND event_type = 'Entry'
        );
    `);
    
    res.json(result.rows);
  } catch (error) {
    console.error("Error fetching active sessions:", error);
    res.status(500).json({ error: 'Failed to fetch active sessions' });
  }
});

router.get('/health', (req, res) => res.json({ status: 'ok' }));



export default router;