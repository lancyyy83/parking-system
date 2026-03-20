import express from "express";
import pool from "../db.js";

const router = express.Router();

router.use(async (req, res, next) => {
  try {
    await pool.query('SET search_path TO test, public');
    next();
  } catch (err) {
    next(err);
  }
});
//health check
router.get('/health', (req, res) => {
    res.json({ status: 'ok', message: 'API is running' })
})


router.get('/', async (req, res) => {
  try {
    const query = `
      SELECT 
        p.amount_paid, 
        p.payment_method, 
        p.paid_at, -- Added this so ORDER BY works reliably and frontend can show dates
        v.plate_number 
      FROM test.payments p 
      INNER JOIN test.parking_session ps ON p.session_id = ps.session_id 
      INNER JOIN test.vehicle v ON ps.vehicle_id = v.vehicle_id 
      ORDER BY p.paid_at DESC
    `;

    const result = await pool.query(query);

    // If no rows, return an empty array [] instead of a message object.
    // This is a "Best Practice" for APIs—it prevents the frontend from crashing 
    // when it tries to .map() over the result.
    if (result.rows.length === 0) {
      return res.status(200).json([]); 
    }

    // Always send the rows as a JSON array
    return res.json(result.rows);

  } catch (error) {
    console.error('Database Error:', error);
    // Ensure we send a valid JSON object even on failure
    return res.status(500).json({ 
      error: 'Failed to fetch reports',
      details: error.message 
    });
  }
});

router.get('/tenants', async (req,res) => {
  try{
    const query = 'SELECT i.invoice_id, i.billing_period, i.amount_due, i.status AS invoice_status, t.name AS tenant_name, p.payment_method, p.paid_at FROM test.invoice i JOIN test.hospital_tenant t ON i.tenant_id = t.tenant_id LEFT JOIN test.payments p ON i.invoice_id = p.invoice_id ORDER BY p.paid_at DESC';
    const result = await pool.query(query);

    if (result.rows.length === 0){
      return res.status(200).json([]);
    }

    return res.json(result.rows);

  }catch (error) {
    console.error('Database Error:', error);

    return res.status(500).json({
      error: 'Failed to fetch reports',
      details: error.message
    })

  }
})




export default router;