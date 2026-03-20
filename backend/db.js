import pg from 'pg';
import dotenv from 'dotenv';
import { AsyncLocalStorage } from 'async_hooks';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.resolve(__dirname, '.env') });

export const auditContext = new AsyncLocalStorage();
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
  options: '-c search_path=test'
});

// Natively catch every database connection as it's created
pool.on('connect', (client) => {
  const originalQuery = client.query.bind(client);

  // Intercept the queries made by this connection
  client.query = async function (...args) {
    // 1. Extract the SQL string 
    let text = '';
    if (typeof args[0] === 'string') text = args[0];
    else if (typeof args[0] === 'object' && args[0].text) text = args[0].text;

    // 2. Check if this is modifying data
    const isModifying = /^\s*(INSERT|UPDATE|DELETE)/i.test(text);
    
    // 3. Grab the User ID from the Express request bubble
    const req = auditContext.getStore();
    const userId = req?.user?.id || req?.user?.user_id;

    if (isModifying && userId) {
      try {
        // THE FIX: Use standard SET (Works perfectly without BEGIN/COMMIT)
        await originalQuery(`SET myapp.current_user_id = '${userId}'`);
        
        // Execute your actual check-in / route query
        const result = await originalQuery(...args);
        
        // SECURITY: Wipe the ID cleanly so it doesn't leak to other queries
        await originalQuery(`RESET myapp.current_user_id`);
        
        return result;
      } catch (error) {
        // Still wipe the ID even if the query fails (e.g., a bad check-in)
        await originalQuery(`RESET myapp.current_user_id`).catch(() => {});
        throw error;
      }
    }

    // Normal, lightning-fast execution for SELECTs and unauthenticated queries
    return originalQuery(...args);
  };
});

// Test connection on boot
pool.query('SELECT NOW()', (err, res) => {
  if (err) {
    console.error('❌ Database connection error:', err.stack);
  } else {
    console.log('✅ Database connected at:', res.rows[0].now);
  }
}); 

export default pool;