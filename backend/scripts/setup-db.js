require('dotenv').config();
const fs = require('fs');
const path = require('path');
const { pool } = require('../config/database');

(async () => {
  try {
    const sql = fs.readFileSync(path.join(__dirname, '../database/schema.sql'), 'utf8');
    await pool.query(sql);
    console.log('Database schema created successfully.');
  } catch (error) {
    console.error('Database schema setup failed:', error.message);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
})();
