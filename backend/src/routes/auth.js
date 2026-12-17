import { Router } from 'express';
import { ApiError, FieldErrors, badRequest } from '../errors.js';
import { decoyHash, hashPassword, verifyPassword } from '../security/passwords.js';
import { COOKIE, accountBlocked, blockedError, cookieOptions, createSession, requireUser, revokeSession, revokeUserSessions } from '../security/sessions.js';
import { EMAIL, checkPassword, checkSchoolPassword, requireBody, text } from '../validation.js';

// Failed sign-ins allowed in WINDOW: per email address and per IP address.
const WINDOW_MINUTES = 15, PER_EMAIL = 5, PER_IP = 30;

export const publicUser = user => user && { id: user.id, role: user.role, email: user.email, name: user.name };

export function authRoutes({ pool, config }) {
  const router = Router();

  router.post('/login', async (request, response) => {
    const body = requireBody(request.body);
    const email = text(body.email, 200).toLowerCase();
    const password = typeof body.password === 'string' ? body.password : '';
    const errors = new FieldErrors();
    if (!EMAIL.test(email)) errors.add('email', 'Enter your email address.');
    if (!password) errors.add('password', 'Enter your password.');
    errors.throwIfAny('Enter your email and password.');
    const ip = request.ip || '';

    const { rows: [recent] } = await pool.query(
      `SELECT count(*) FILTER (WHERE email = $1) AS by_email, count(*) FILTER (WHERE ip = $2) AS by_ip
         FROM login_attempts WHERE NOT success AND created_at > now() - make_interval(mins => $3) AND (email = $1 OR ip = $2)`,
      [email, ip, WINDOW_MINUTES]);
    if (recent.by_email >= PER_EMAIL || recent.by_ip >= PER_IP) {
      throw new ApiError(429, 'RATE_LIMITED', `Too many unsuccessful sign-in attempts. Please wait ${WINDOW_MINUTES} minutes and try again.`);
    }

    const { rows: [user] } = await pool.query('SELECT id, password_hash, enabled, expires_at FROM users WHERE email = $1', [email]);
    const ok = await verifyPassword(password, user ? user.password_hash : await decoyHash());
    await pool.query('INSERT INTO login_attempts (email, ip, success) VALUES ($1, $2, $3)', [email, ip.slice(0, 100), !!(user && ok)]);
    if (!user || !ok) throw new ApiError(401, 'INVALID_CREDENTIALS', 'Incorrect email or password.');
    const blocked = accountBlocked(user);
    if (blocked) throw blockedError(blocked);

    const { token, csrfToken } = await createSession(pool, user.id, { ttlMs: config.sessionTtlMs, userAgent: request.get('user-agent') || '', ip });
    response.cookie(COOKIE, token, cookieOptions(config));
    const { rows: [account] } = await pool.query('SELECT id, role, email, name FROM users WHERE id = $1', [user.id]);
    response.json({ user: publicUser(account), csrfToken });
  });

  router.post('/logout', async (request, response) => {
    if (request.user) await revokeSession(pool, request.user.session_id);
    response.clearCookie(COOKIE, { ...cookieOptions(config), maxAge: undefined });
    response.json({ ok: true });
  });

  // The signed-in account, and the token its forms send back (CSRF). Not signed in: user null, with the reason
  // when the account was just disabled or expired.
  router.get('/session', (request, response) => {
    response.set('Cache-Control', 'no-store');
    if (!request.user) return response.json({ user: null, ...(request.blocked ? { blocked: request.blocked } : {}) });
    response.json({ user: publicUser(request.user), csrfToken: request.user.csrf_token });
  });

  // Changing your own password signs out your other devices.
  router.post('/password', requireUser, async (request, response) => {
    const body = requireBody(request.body);
    const errors = new FieldErrors();
    if (typeof body.currentPassword !== 'string' || !body.currentPassword) errors.add('currentPassword', 'Enter your current password.');
    (request.user.role === 'admin' ? checkPassword : checkSchoolPassword)(errors, 'newPassword', body.newPassword);
    errors.throwIfAny();
    const { rows: [user] } = await pool.query('SELECT password_hash FROM users WHERE id = $1', [request.user.id]);
    if (!user || !(await verifyPassword(body.currentPassword, user.password_hash))) throw badRequest('Your current password is incorrect.', { currentPassword: 'This is not your current password.' });
    await pool.query('UPDATE users SET password_hash = $2, updated_at = now() WHERE id = $1', [request.user.id, await hashPassword(body.newPassword)]);
    await revokeUserSessions(pool, request.user.id, request.user.session_id);
    response.json({ ok: true });
  });

  return router;
}
