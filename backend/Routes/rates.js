import express from "express";
import pool from "../db.js";
import { authenticateToken } from './authmiddleware.js'

const router = express.Router();


// GET all rates
router.get("/", async (req, res) => {
  try {

    const result = await pool.query(`
      SELECT 
        r.rate_id,
        r.base_rate,
        r.hourly_rate,
        r.overnight_rate,
        vt.type_name AS vehicle_type
      FROM rates r
      JOIN vehicle_types vt
      ON r.type_id = vt.type_id
      ORDER BY r.rate_id
    `);

    res.json(result.rows);

  } catch (err) {
    console.error("Error fetching rates:", err);
    res.status(500).json({ error: "Server error" });
  }
});


// UPDATE rate
router.put("/:rate_id", authenticateToken, async (req, res) => {

  const { rate_id } = req.params;
  const { base_rate, hourly_rate, overnight_rate } = req.body;

  try {

    const result = await pool.query(
      `
      UPDATE rates
      SET base_rate = $1,
          hourly_rate = $2,
          overnight_rate = $3
      WHERE rate_id = $4
      RETURNING *
      `,
      [base_rate, hourly_rate, overnight_rate, rate_id]
    );

    res.json(result.rows[0]);

  } catch (err) {
    console.error("Error updating rate:", err);
    res.status(500).json({ error: "Server error" });
  }
});

// GET all vehicle types with rate status
router.get("/vehicle-types", authenticateToken, async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT 
        vt.type_id,
        vt.type_name,
        r.rate_id
      FROM vehicle_types vt
      LEFT JOIN rates r
      ON vt.type_id = r.type_id
      ORDER BY vt.type_name
    `);

    res.json(result.rows);
  } catch (err) {
    console.error("Error fetching vehicle types:", err);
    res.status(500).json({ error: "Server error" });
  }
});

// CREATE new rate
router.post("/", authenticateToken, async (req, res) => {
  const { type_id, base_rate, hourly_rate, overnight_rate } = req.body;

  try {
    const existing = await pool.query(
      `SELECT * FROM rates WHERE type_id = $1`,
      [type_id]
    );

    if (existing.rows.length > 0) {
      return res.status(400).json({
        error: "Rate already exists for this vehicle type",
      });
    }

    const result = await pool.query(
      `
      INSERT INTO rates (type_id, base_rate, hourly_rate, overnight_rate)
      VALUES ($1, $2, $3, $4)
      RETURNING *
      `,
      [
        type_id,
        base_rate ?? 0,
        hourly_rate ?? 0,
        overnight_rate ?? 0
      ]
    );

    res.status(201).json(result.rows[0]);

  } catch (err) {
    console.error("Error creating rate:", err);
    res.status(500).json({ error: err.message }); // 👈 show real error
  }
});

export default router;