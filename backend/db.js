import pg from 'pg';
import dotenv from 'dotenv';
import { AsyncLocalStorage } from 'async_hooks';

dotenv.config();

// 1. Export the context so the server can wrap incoming requests
export const auditContext = new AsyncLocalStorage();

// Destructure Pool from the pg module
const { Pool } = pg;

const pool = new Pool({
  user: process.env.DB_USER,
  host: process.env.DB_HOST,
  database: process.env.DB_NAME,
  password: process.env.DB_PASSWORD,
  port: process.env.DB_PORT || 5432,
  max: 5,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 5000,
});

// 2. Save the original query function before we overwrite it
const originalPoolQuery = pool.query.bind(pool);

// 3. THE SMART INTERCEPTOR
pool.query = async function (text, params, callback) {
  // Extract the SQL string
  const sqlString = typeof text === 'string' ? text : text?.text || '';
  
  // Check if this query modifies data. We don't want to slow down SELECTs!
  const isModifying = /^\s*(INSERT|UPDATE|DELETE)/i.test(sqlString);
  
  // Grab the request object from the invisible AsyncLocalStorage bubble
  const req = auditContext.getStore(); 
  
  // Extract the ID (make sure this matches how you store it in your JWT!)
  const userId = req?.user?.user_id || req?.user?.id;

  if (isModifying && userId) {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      
      // Whisper the ID to PostgreSQL
      await client.query(`SET LOCAL myapp.current_user_id = '${userId}'`);
      
      // Run the actual query the route asked for using the CLIENT, not the pool
      const result = await client.query(text, params);
      
      await client.query('COMMIT');
      return result;
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  // If it's a SELECT, or there is no logged-in user, run the normal fast query
  return originalPoolQuery(text, params, callback);
};

// Test the connection immediately (This is a SELECT, so it runs normally!)
pool.query('SELECT NOW()', (err, res) => {
  if (err) {
    console.error('❌ Database connection error:', err.stack);
  } else {
    console.log('✅ Database connected at:', res.rows[0].now);
  }
}); 

export default pool;