const { Pool } = require('pg');
const {databaseConnection}=require('./databaseTls');
require('dotenv').config();

const pool = new Pool({
  ...databaseConnection(process.env),
  max: 10,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 5000,
  query_timeout: 12000,
});

pool.on("error", err => console.error("PostgreSQL idle client error:", err.code || "UNKNOWN"));

if(process.env.DATABASE_SSL_VERIFY!=='true')console.warn('Database TLS certificate verification is not enabled. See Phase 6 deployment notes.');

// Test connection on boot
pool.query('SELECT 1;', (err, res) => {
  if (err) {
    console.error('PostgreSQL connection test failed:', err.code || 'UNKNOWN');
  } else {
    console.log('PostgreSQL connection ready.');
  }
});

module.exports = {
  query: (text, params) => pool.query(text, params),
  pool,
};