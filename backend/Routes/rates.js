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

//get missing vehicle types
router.get("/missing", async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT vt.type_id, vt.type_name
      FROM vehicle_types vt
      WHERE NOT EXISTS (
        SELECT 1
        FROM rates r
        WHERE r.type_id = vt.type_id
      )
      ORDER BY vt.type_id
    `);

    res.json(result.rows);
  } catch (err) {
    console.error("Error fetching missing vehicle types:", err);
    res.status(500).json({ error: "Server error" });
  }
});

// CREATE new rate
router.post("/", authenticateToken, async (req, res) => {
  const { type_id, base_rate, hourly_rate, overnight_rate } = req.body;

  try {
    const result = await pool.query(`
      INSERT INTO rates (type_id, base_rate, hourly_rate, overnight_rate)
      VALUES ($1, $2, $3, $4)
      RETURNING *
    `, [type_id, base_rate, hourly_rate, overnight_rate]);

    res.json(result.rows[0]);
  } catch (err) {
    console.error("Error creating rate:", err);
    res.status(500).json({ error: "Server error" });
  }
});
export default router;