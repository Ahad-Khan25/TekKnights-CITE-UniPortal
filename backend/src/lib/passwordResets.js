const crypto = require('crypto');
const { query } = require('../db');

// Reset codes: 8 chars, no ambiguous characters (0/O, 1/I/L)
const ALPHA = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const CODE_TTL_MINUTES = 30;
const MAX_CODE_ATTEMPTS = 5;

function generateResetCode(len = 8) {
  let s = '';
  for (let i = 0; i < len; i++) s += ALPHA[crypto.randomInt(ALPHA.length)];
  return s;
}

let initPromise = null;
function ensurePasswordResetTable() {
  if (!initPromise) {
    initPromise = (async () => {
      await query(`
        CREATE TABLE IF NOT EXISTS password_resets (
          id SERIAL PRIMARY KEY,
          user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          status TEXT NOT NULL CHECK (status IN ('requested','issued','used','expired','dismissed')),
          code_hash TEXT,
          attempts INT NOT NULL DEFAULT 0,
          requested_at TIMESTAMPTZ,
          issued_at TIMESTAMPTZ,
          expires_at TIMESTAMPTZ,
          used_at TIMESTAMPTZ,
          issued_by INT REFERENCES users(id) ON DELETE SET NULL,
          created_at TIMESTAMPTZ NOT NULL DEFAULT now()
        )
      `);
      await query(`CREATE INDEX IF NOT EXISTS idx_password_resets_user ON password_resets(user_id, status)`);
      await query(`ALTER TABLE password_resets ENABLE ROW LEVEL SECURITY`);
    })().catch((err) => {
      initPromise = null;
      throw err;
    });
  }
  return initPromise;
}

module.exports = {
  ensurePasswordResetTable,
  generateResetCode,
  CODE_TTL_MINUTES,
  MAX_CODE_ATTEMPTS,
};
