import { Pool } from 'pg';
import dotenv from 'dotenv';
dotenv.config();

const db = new Pool({
  user: process.env.DB_USER,
  host: process.env.DB_HOST,
  database: process.env.DB_NAME,
  password: process.env.DB_PASSWORD,
  port: process.env.DB_PORT || 5432,
});

// Test the connection immediately (optional but helpful)
try {
  db.query('SELECT NOW()').then(res => {
    console.log('✅ Database connected at:', res.rows[0].now);
  }).catch(err => {
    console.error('❌ Database connection error:', err.stack);
  });
} catch (err) {
  console.error('❌ Database connection error:', err);
}

export default db;