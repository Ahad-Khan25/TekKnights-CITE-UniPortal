const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env'), quiet: true });
const { Pool, types } = require('pg');

// Return DATE columns as 'YYYY-MM-DD' strings (avoid timezone shifts) and NUMERIC as numbers
types.setTypeParser(1082, (v) => v);
types.setTypeParser(1700, (v) => (v === null ? null : parseFloat(v)));
types.setTypeParser(20, (v) => parseInt(v, 10));

// Clean common dashboard paste issues (surrounding quotes/spaces and sslmode overriding pg ssl option)
function cleanDatabaseUrl(raw) {
  if (!raw) return raw;
  let s = String(raw).trim().replace(/^['"]|['"]$/g, '');
  // Remove sslmode=... from query string so pg-connection-string does not overwrite ssl: { rejectUnauthorized: false }
  s = s.replace(/([?&])sslmode=[^&]*(&?)/gi, (_, p1, p2) => (p1 === '?' && p2 ? '?' : p2 ? p1 : ''));
  s = s.replace(/[?&]$/, '');
  return s;
}

if (process.env.JWT_SECRET) {
  process.env.JWT_SECRET = process.env.JWT_SECRET.trim();
}

const connectionString = cleanDatabaseUrl(process.env.DATABASE_URL);
if (!connectionString) {
  console.error('DATABASE_URL is not set (see .env.example)');
}

const isLocal = /localhost|127\.0\.0\.1/.test(connectionString || '');

const pool = new Pool({
  connectionString,
  ssl: isLocal ? false : { rejectUnauthorized: false },
  max: Number(process.env.PG_POOL_MAX || 10),
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 15000,
});

pool.on('error', (err) => console.error('pg pool error', err.message));

const query = (text, params) => pool.query(text, params);

// Run fn(client) inside BEGIN/COMMIT; ROLLBACK on any error.
async function tx(fn) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await fn(client);
    await client.query('COMMIT');
    return result;
  } catch (err) {
    try { await client.query('ROLLBACK'); } catch (_) { /* ignore */ }
    throw err;
  } finally {
    client.release();
  }
}

module.exports = { pool, query, tx };
