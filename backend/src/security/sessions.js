import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import { transaction } from '../db.js';
import { ApiError, conflict, forbidden, unauthorized } from '../errors.js';

export const COOKIE = 'mg_session';
const hashToken = token => createHash('sha256').update(token).digest();

// An account can sign in while it is enabled and its optional expiry has not passed.
export const accountBlocked = user => !user.enabled ? 'ACCOUNT_DISABLED' : user.expires_at && new Date(user.expires_at) <= new Date() ? 'ACCOUNT_EXPIRED' : null;
const BLOCKED_MESSAGE = {
  ACCOUNT_DISABLED: 'This account is disabled. Please contact your administrator.',
  ACCOUNT_EXPIRED: 'This account’s access has expired. Please contact your administrator.'
};
export const blockedError = code => new ApiError(403, code, BLOCKED_MESSAGE[code]);

export const ACTIVE_SESSION = 'revoked_at IS NULL AND expires_at > now()';

// Creates a session for the user, counting the device limit inside one transaction. The user's row is locked
// (FOR UPDATE), so two sign-ins at the same moment are counted one after the other and cannot both take the
// last free place.
export async function createSession(pool, userId, { ttlMs, userAgent = '', ip = '' }) {
  return transaction(pool, async client => {
    const { rows: [user] } = await client.query('SELECT id, enabled, expires_at, device_limit FROM users WHERE id = $1 FOR UPDATE', [userId]);
    if (!user) throw unauthorized('This account no longer exists.');
    const blocked = accountBlocked(user);
    if (blocked) throw blockedError(blocked);
    if (user.device_limit !== null) {
      const { rows: [{ count }] } = await client.query(`SELECT count(*) FROM sessions WHERE user_id = $1 AND ${ACTIVE_SESSION}`, [userId]);
      if (count >= user.device_limit) {
        throw conflict('DEVICE_LIMIT', `This account is already signed in on ${user.device_limit} ${user.device_limit === 1 ? 'device' : 'devices'}, its limit. Sign out on another device, or ask your administrator to sign out all devices.`);
      }
    }
    const token = randomBytes(32).toString('base64url');
    const csrfToken = randomBytes(24).toString('base64url');
    await client.query(
      'INSERT INTO sessions (user_id, token_hash, csrf_token, user_agent, ip, expires_at) VALUES ($1, $2, $3, $4, $5, $6)',
      [userId, hashToken(token), csrfToken, userAgent.slice(0, 300), ip.slice(0, 100), new Date(Date.now() + ttlMs)]);
    return { token, csrfToken };
  });
}

export async function findSession(pool, token) {
  if (typeof token !== 'string' || token.length < 20 || token.length > 100) return null;
  const { rows: [row] } = await pool.query(
    `SELECT s.id AS session_id, s.csrf_token, s.last_seen_at, u.id, u.role, u.email, u.name, u.enabled, u.expires_at, u.device_limit, u.all_content
       FROM sessions s JOIN users u ON u.id = s.user_id
      WHERE s.token_hash = $1 AND s.revoked_at IS NULL AND s.expires_at > now()`,
    [hashToken(token)]);
  return row || null;
}

export const revokeSession = (db, sessionId) => db.query('UPDATE sessions SET revoked_at = now() WHERE id = $1 AND revoked_at IS NULL', [sessionId]);
export const revokeUserSessions = (db, userId, exceptSessionId = null) =>
  db.query('UPDATE sessions SET revoked_at = now() WHERE user_id = $1 AND revoked_at IS NULL AND ($2::uuid IS NULL OR id <> $2)', [userId, exceptSessionId]);

export function cookieOptions(config) {
  return { httpOnly: true, sameSite: 'lax', secure: config.cookieSecure, path: '/', maxAge: config.sessionTtlMs };
}

// Reads the session cookie on every API request. A disabled or expired account loses its sessions at once.
export function sessionMiddleware(pool, config) {
  return async (request, response, next) => {
    request.user = null;
    const token = request.cookies[COOKIE];
    if (!token) return next();
    const session = await findSession(pool, token);
    if (!session) { response.clearCookie(COOKIE, { ...cookieOptions(config), maxAge: undefined }); return next(); }
    const blocked = accountBlocked(session);
    if (blocked) {
      await revokeUserSessions(pool, session.id);
      response.clearCookie(COOKIE, { ...cookieOptions(config), maxAge: undefined });
      request.blocked = blocked;
      return next();
    }
    request.user = session;
    // last seen, at most once a minute (the admin's device list shows it)
    if (Date.now() - new Date(session.last_seen_at).getTime() > 60000) {
      pool.query('UPDATE sessions SET last_seen_at = now() WHERE id = $1', [session.session_id]).catch(() => {});
    }
    next();
  };
}

export function requireUser(request, response, next) {
  if (request.user) return next();
  next(request.blocked ? blockedError(request.blocked) : unauthorized());
}
export function requireAdmin(request, response, next) {
  if (!request.user) return next(request.blocked ? blockedError(request.blocked) : unauthorized());
  if (request.user.role !== 'admin') return next(forbidden('This needs an administrator account.'));
  next();
}

// CSRF: every state-changing request of a signed-in browser carries the session's own token in a header, which a
// page on another site cannot read or send.
export function requireCsrf(request, response, next) {
  if (['GET', 'HEAD', 'OPTIONS'].includes(request.method) || !request.user) return next();
  const sent = Buffer.from(String(request.get('x-csrf-token') || ''));
  const expected = Buffer.from(request.user.csrf_token);
  if (sent.length !== expected.length || !timingSafeEqual(sent, expected)) {
    return next(new ApiError(403, 'CSRF', 'Your session needs refreshing. Reload the page and try again.'));
  }
  next();
}

// Origin check: a state-changing request must come from one of this app's own pages.
export function requireOrigin(config) {
  return (request, response, next) => {
    if (['GET', 'HEAD', 'OPTIONS'].includes(request.method)) return next();
    let origin = request.get('origin');
    if (!origin) {
      try { origin = new URL(request.get('referer') || '').origin; } catch { origin = ''; }
    }
    if (!origin || !config.origins.includes(origin)) return next(new ApiError(403, 'ORIGIN', 'This request did not come from the Maxford Global site.'));
    next();
  };
}
