import express from "express";
import pool from "../db.js";

const router = express.Router();

router.get("/parked-vehicles", async (req, res) => {
  const { plate } = req.query;
  try {
    const result = await pool.query(
      `
      SELECT 
        ps.session_id,
        v.plate_number,
        ps.space_id,
        ps.entry_time,
        ps.total_fee,
        ps.status
      FROM test.parking_session ps
      JOIN test.vehicle v ON ps.vehicle_id = v.vehicle_id
      WHERE v.plate_number = $1
        AND ps.exit_time IS NULL
      LIMIT 1
    `,
      [plate?.toString().toUpperCase()],
    );

    res.json(result.rows[0] || null);
  } catch (err) {
    res.status(500).json({ error: "Lookup failed" });
  }
});
export default router;
