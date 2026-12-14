const { Pool } = require('pg');

const useSsl = process.env.DB_SSL === 'true';
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: useSsl ? { rejectUnauthorized: false } : false,
  max: Number(process.env.DB_POOL_MAX || 10),
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 5000,
});

pool.on('error', (error) => {
  console.error('[PostgreSQL] Unexpected idle client error:', error.message);
});

async function query(text, params = []) {
  return pool.query(text, params);
}

async function checkDatabase() {
  await pool.query('SELECT 1');
}

module.exports = { pool, query, checkDatabase };
