// dbHelper.js
import pool from "../db.js";
/**
 * Wraps your database queries in a secure transaction and 
 * automatically injects the User ID for the PostgreSQL Audit Trail.
 */
export const withAuditTransaction = async (req, res, logic) => {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // 1. Automatically set the User ID if they are logged in
    if (req.user && (req.user.id || req.user.user_id)) {
      const userId = req.user.id || req.user.user_id; 
      await client.query(`SELECT set_config('app.current_user_id', $1::text, true)`, [userId]);
    }

    // 2. Run your specific route logic using this specific client!
    await logic(client);

    // 3. Automatically save and cleanup
    await client.query('COMMIT');
  } catch (err) {
    await client.query('ROLLBACK');
    console.error("Transaction Error:", err);
    
    // Only send a response if the inner logic hasn't already sent one
    if (!res.headersSent) {
      res.status(500).json({ error: err.message || "Database transaction failed" });
    }
  } finally {
    client.release();
  }
};