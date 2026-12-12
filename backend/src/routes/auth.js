const router = require('express').Router();
const bcrypt = require('bcryptjs');
const { query, tx } = require('../db');
const { auth, sign } = require('../middleware/auth');
const { loginLimiter, passwordResetLimiter } = require('../middleware/rateLimit');
const { AppError, ah } = require('../middleware/errorHandler');
const {
  ensurePasswordResetTable,
  generateResetCode,
  CODE_TTL_MINUTES,
  MAX_CODE_ATTEMPTS,
} = require('../lib/passwordResets');

const publicUser = (u) => ({
  id: u.id, name: u.name, rollNumber: u.roll_number, email: u.email, role: u.role,
  semester: u.semester, department: u.department, program: u.program, feeDefaulter: u.fee_defaulter,
});

function validateNewPassword(pw) {
  const p = String(pw || '');
  if (p.length < 6) {
    throw new AppError(400, 'WEAK_PASSWORD', 'New password must be at least 6 characters.');
  }
  return p;
}

function maskEmail(email) {
  const [local, domain] = String(email || '').split('@');
  if (!domain) return '***';
  const head = local.slice(0, 3);
  return `${head}***@${domain}`;
}

router.post('/login', loginLimiter, ah(async (req, res) => {
  const identifier = String((req.body && req.body.identifier) || '').trim().toLowerCase();
  const password = String((req.body && req.body.password) || '');
  if (!identifier || !password) throw new AppError(400, 'BAD_INPUT', 'Enter your roll number (or email) and password.');
  const { rows } = await query(
    `SELECT id, name, roll_number, email, role, semester, department, program, fee_defaulter, password_hash
       FROM users WHERE lower(roll_number) = $1 OR lower(email) = $1 LIMIT 1`, [identifier]);
  const u = rows[0];
  const ok = u ? await bcrypt.compare(password, u.password_hash) : false;
  if (!ok) throw new AppError(401, 'INVALID_CREDENTIALS', 'Invalid credentials');
  res.json({ token: sign(u), user: publicUser(u) });
}));

router.get('/me', auth, ah(async (req, res) => {
  const { rows } = await query(
    `SELECT id, name, roll_number, email, role, semester, department, program, fee_defaulter
       FROM users WHERE id = $1`, [req.user.id]);
  if (!rows[0]) throw new AppError(401, 'UNAUTHORIZED', 'Please log in.');
  res.json({ user: publicUser(rows[0]) });
}));

/* ---------------- Forgot password (public) ----------------
 * Mode 1 (Self-service OTP): verify Roll Number / Staff ID + Registered University Email ->
 *   issues a 30-minute single-use 8-char reset code (delivered via simulated campus email dispatch).
 * Mode 2 (Admin helpdesk request): { identifier, requestAdmin: true } ->
 *   queues a reset request for Admin -> Students & Teachers.
 */
const GENERIC_FORGOT_MESSAGE =
  'If an account matches that Roll Number / Staff ID or email, a reset request has been sent to the Admin portal. Collect your one-time reset code from the admin, then enter it below.';

router.post('/forgot-password', passwordResetLimiter, ah(async (req, res) => {
  await ensurePasswordResetTable();
  const b = req.body || {};
  const identifier = String(b.identifier || '').trim().toLowerCase();
  const email = String(b.email || '').trim().toLowerCase();
  const requestAdmin = !!b.requestAdmin;

  if (!identifier) {
    throw new AppError(400, 'BAD_INPUT', 'Enter your Roll Number / Staff ID.');
  }

  if (requestAdmin) {
    const { rows: [u] } = await query(
      `SELECT id, role FROM users WHERE lower(roll_number) = $1 OR lower(email) = $1 LIMIT 1`,
      [identifier]
    );
    if (u && u.role !== 'admin') {
      const { rows: open } = await query(
        `SELECT id FROM password_resets WHERE user_id = $1 AND status = 'requested' ORDER BY id DESC LIMIT 1`,
        [u.id]
      );
      if (open[0]) {
        await query(`UPDATE password_resets SET requested_at = now() WHERE id = $1`, [open[0].id]);
      } else {
        await query(
          `INSERT INTO password_resets (user_id, status, requested_at) VALUES ($1, 'requested', now())`,
          [u.id]
        );
      }
    }
    return res.json({ ok: true, mode: 'admin_requested', message: GENERIC_FORGOT_MESSAGE });
  }

  if (!email) {
    throw new AppError(400, 'BAD_INPUT', 'Enter your registered university email to receive a reset code.');
  }

  const { rows: [u] } = await query(
    `SELECT id, name, roll_number, email, role
       FROM users
      WHERE lower(roll_number) = $1 AND lower(email) = $2
      LIMIT 1`,
    [identifier, email]
  );

  if (!u) {
    throw new AppError(
      400,
      'VERIFICATION_FAILED',
      'Roll Number / Staff ID and University Email do not match. Check both fields or request a reset code from Admin.'
    );
  }

  const code = generateResetCode(8);
  const codeHash = await bcrypt.hash(code, 10);

  await tx(async (db) => {
    await db.query(
      `UPDATE password_resets SET status = 'expired' WHERE user_id = $1 AND status IN ('requested','issued')`,
      [u.id]
    );
    await db.query(
      `INSERT INTO password_resets (user_id, status, code_hash, attempts, issued_at, expires_at)
       VALUES ($1, 'issued', $2, 0, now(), now() + ($3 || ' minutes')::interval)`,
      [u.id, codeHash, String(CODE_TTL_MINUTES)]
    );
  });

  res.json({
    ok: true,
    mode: 'code_sent',
    resetCode: code,
    rollNumber: u.roll_number,
    maskedEmail: maskEmail(u.email),
    validMinutes: CODE_TTL_MINUTES,
    message: `Verification code dispatched to ${maskEmail(u.email)} (valid for ${CODE_TTL_MINUTES} minutes).`,
  });
}));

/* ---------------- Reset password with one-time code (public) ---------------- */
router.post('/reset-password', passwordResetLimiter, ah(async (req, res) => {
  await ensurePasswordResetTable();
  const b = req.body || {};
  const identifier = String(b.identifier || '').trim().toLowerCase();
  const code = String(b.code || '').trim().toUpperCase().replace(/[\s-]/g, '');
  if (!identifier || !code) {
    throw new AppError(400, 'BAD_INPUT', 'Enter your Roll Number / Staff ID and the 8-character reset code.');
  }
  const newPassword = validateNewPassword(b.newPassword);

  const INVALID = new AppError(
    400,
    'INVALID_RESET_CODE',
    'Invalid or expired reset code. Generate a new code or contact the admin office.'
  );

  const out = await tx(async (db) => {
    const { rows: [u] } = await db.query(
      `SELECT id, name, roll_number, password_hash FROM users WHERE lower(roll_number) = $1 OR lower(email) = $1 LIMIT 1`,
      [identifier]
    );
    if (!u) return { error: INVALID };

    const { rows: [r] } = await db.query(
      `SELECT id, code_hash, attempts, expires_at > now() AS live
         FROM password_resets
        WHERE user_id = $1 AND status = 'issued'
        ORDER BY issued_at DESC LIMIT 1
        FOR UPDATE`,
      [u.id]
    );
    if (!r || !r.live || !r.code_hash) {
      if (r && !r.live) {
        await db.query(`UPDATE password_resets SET status = 'expired' WHERE id = $1`, [r.id]);
      }
      return { error: INVALID };
    }

    const match = await bcrypt.compare(code, r.code_hash);
    if (!match) {
      const attempts = r.attempts + 1;
      await db.query(
        `UPDATE password_resets SET attempts = $2, status = CASE WHEN $2 >= $3 THEN 'expired' ELSE status END WHERE id = $1`,
        [r.id, attempts, MAX_CODE_ATTEMPTS]
      );
      return {
        error:
          attempts >= MAX_CODE_ATTEMPTS
            ? new AppError(
                400,
                'INVALID_RESET_CODE',
                'Too many incorrect attempts. This reset code has been cancelled; request a new one.'
              )
            : INVALID,
      };
    }

    if (await bcrypt.compare(newPassword, u.password_hash)) {
      throw new AppError(400, 'SAME_PASSWORD', 'Choose a new password that is different from your previous one.');
    }

    const hash = await bcrypt.hash(newPassword, 10);
    await db.query(`UPDATE users SET password_hash = $2 WHERE id = $1`, [u.id, hash]);
    await db.query(`UPDATE password_resets SET status = 'used', used_at = now() WHERE id = $1`, [r.id]);
    await db.query(
      `UPDATE password_resets SET status = 'expired' WHERE user_id = $1 AND id <> $2 AND status IN ('requested','issued')`,
      [u.id, r.id]
    );
    return { user: u };
  });

  if (out.error) throw out.error;
  res.json({
    ok: true,
    rollNumber: out.user.roll_number,
    message: 'Your password has been reset successfully. You can now sign in with your new password.',
  });
}));

/* ---------------- Change password (logged-in user) ---------------- */
router.post('/change-password', auth, ah(async (req, res) => {
  const b = req.body || {};
  const currentPassword = String(b.currentPassword || '');
  if (!currentPassword) throw new AppError(400, 'BAD_INPUT', 'Enter your current password.');
  const newPassword = validateNewPassword(b.newPassword);

  const { rows: [u] } = await query(`SELECT id, password_hash FROM users WHERE id = $1`, [req.user.id]);
  if (!u) throw new AppError(401, 'UNAUTHORIZED', 'Please log in.');
  if (!(await bcrypt.compare(currentPassword, u.password_hash))) {
    throw new AppError(400, 'WRONG_PASSWORD', 'Your current password is incorrect.');
  }
  if (await bcrypt.compare(newPassword, u.password_hash)) {
    throw new AppError(400, 'SAME_PASSWORD', 'Choose a new password that is different from your current one.');
  }
  const hash = await bcrypt.hash(newPassword, 10);
  await query(`UPDATE users SET password_hash = $2 WHERE id = $1`, [u.id, hash]);
  res.json({ ok: true, message: 'Password updated successfully.' });
}));

module.exports = router;
