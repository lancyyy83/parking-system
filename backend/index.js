
const express = require('express');
const db = require('./db');
const cors = require('cors');
const app = express();

app.use(cors());
app.use(express.json());

// Get all vehicles or filter by plate
app.get('/api/vehicles', async (req, res) => {
  const { plate } = req.query;
  try {
    if (plate) {
      const result = await db.query('SELECT * FROM vehicle WHERE plate_number = $1', [plate]);
      return res.json(result.rows);
    }
    const result = await db.query('SELECT * FROM vehicle ORDER BY plate_number');
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch vehicles' });
  }
});

// Get parking lots and their available spaces
app.get('/api/parkinglots', async (req, res) => {
  try {
    const lots = await db.query('SELECT * FROM parkinglot ORDER BY lot_id');
    const spaces = await db.query('SELECT * FROM parkingspace ORDER BY space_id');

    // attach spaces to lots
    const lotsWithSpaces = lots.rows.map((lot) => ({
      ...lot,
      spaces: spaces.rows.filter(s => s.lot_id === lot.lot_id),
    }));

    res.json(lotsWithSpaces);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch parking lots' });
  }
});

// Create a checkin event (and vehicle if not exists)
app.post('/api/checkinevent', async (req, res) => {
  const { vehicle, space_id, event_type, occurred_at } = req.body;
  if (!vehicle || !vehicle.plate_number || !space_id || !event_type) {
    return res.status(400).json({ error: 'Missing required fields' });
  }

  const client = await db.connect();
  try {
    await client.query('BEGIN');

    // find or create vehicle
    const vehicleRes = await client.query('SELECT vehicle_id FROM vehicle WHERE plate_number = $1', [vehicle.plate_number]);
    let vehicle_id;
    if (vehicleRes.rows.length > 0) {
      vehicle_id = vehicleRes.rows[0].vehicle_id;
    } else {
      const insertV = await client.query(
        'INSERT INTO vehicle (plate_number, brand, model, color) VALUES ($1,$2,$3,$4) RETURNING vehicle_id',
        [vehicle.plate_number, vehicle.brand || '', vehicle.model || '', vehicle.color || null]
      );
      vehicle_id = insertV.rows[0].vehicle_id;
    }

    // insert checkin event
    const insertEvent = await client.query(
      'INSERT INTO checkinevent (reservation_id, vehicle_id, event_type, occurred_at) VALUES ($1,$2,$3,$4) RETURNING *',
      [null, vehicle_id, event_type, occurred_at || new Date()]
    );

    // mark space occupied
    await client.query('UPDATE parkingspace SET status = $1 WHERE space_id = $2', ['Occupied', space_id]);

    await client.query('COMMIT');
    res.status(201).json({ checkin: insertEvent.rows[0] });
  } catch (err) {
    await client.query('ROLLBACK');
    console.error(err);
    res.status(500).json({ error: 'Failed to create checkin event' });
  } finally {
    client.release();
  }
});

// Update parking space status
app.patch('/api/parkingspace/:id', async (req, res) => {
  const { id } = req.params;
  const { status } = req.body;
  if (!status) return res.status(400).json({ error: 'Missing status' });
  try {
    const result = await db.query('UPDATE parkingspace SET status = $1 WHERE space_id = $2 RETURNING *', [status, id]);
    if (result.rows.length === 0) return res.status(404).json({ error: 'Space not found' });
    res.json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to update space' });
  }
});

app.get('/api/health', (req, res) => res.json({ status: 'ok' }));

app.listen(3000, () => {
  console.log('Server running on http://localhost:3000');
});

// Get parkingspaces with optional filters: ?available=true&space_type=General
app.get('/api/parkingspaces', async (req, res) => {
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

    const result = await db.query(sql, params);
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch parkingspaces' });
  }
});