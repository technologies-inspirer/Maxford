import { Router } from 'express';
import { transaction } from '../db.js';
import { FieldErrors, badRequest, conflict, notFound } from '../errors.js';
import { hashPassword } from '../security/passwords.js';
import { ACTIVE_SESSION, revokeUserSessions } from '../security/sessions.js';
import { schoolProfileJson } from './catalog.js';
import { EMAIL, UUID, checkSchoolPassword, parseDeviceLimit, parseExpiry, parseLimit, parseModules, parseSchoolProfile, requireBody, text } from '../validation.js';
import { COUNTRIES, provincesOf, citiesOf } from '../../../src/data/locations.js';

const ACCOUNT_SELECT = `
  SELECT u.id, u.email, u.name, u.enabled, u.expires_at, u.device_limit, u.all_content, u.demo_pages, u.created_at, u.updated_at, sp.*,
         (SELECT count(*) FROM sessions s WHERE s.user_id = u.id AND s.${ACTIVE_SESSION.replace('expires_at', 's.expires_at')}) AS active_sessions
    FROM users u JOIN school_profiles sp ON sp.user_id = u.id`;

export const statusOf = row => !row.enabled ? 'disabled' : row.expires_at && new Date(row.expires_at) <= new Date() ? 'expired' : 'active';
const accountJson = row => ({
  id: row.id, email: row.email, enabled: row.enabled, expiresAt: row.expires_at, deviceLimit: row.device_limit,
  allContent: row.all_content, demoPages: row.demo_pages, activeSessions: row.active_sessions, status: statusOf(row), createdAt: row.created_at, updatedAt: row.updated_at,
  ...schoolProfileJson(row)
});

async function uniqueEmail(db, email, exceptId = null) {
  const { rows } = await db.query('SELECT 1 FROM users WHERE email = $1 AND ($2::uuid IS NULL OR id <> $2)', [email, exceptId]);
  if (rows.length) throw conflict('EMAIL_TAKEN', 'This email is already used by another account.', { email: 'This email is already used by another account.' });
}

// The account fields of the profile form: login email, status, expiry, device limit and modules.
function parseAccountFields(body, errors) {
  const email = text(body.email, 200).toLowerCase();
  if (!EMAIL.test(email)) errors.add('email', 'Enter a valid login email.');
  const expiresAt = parseExpiry(errors, body.expiresAt, body.timezoneOffset);
  const deviceLimit = parseDeviceLimit(errors, body.deviceLimit);
  const modules = parseModules(errors, body.modules);
  const enabled = body.enabled === undefined ? true : body.enabled === true;
  return { email, expiresAt, deviceLimit, modules, enabled };
}

// The number of pages a demo selection opens in each of its books.
function parseDemoPages(value) {
  const pages = value == null ? 12 : Number(value);
  if (!Number.isInteger(pages) || pages < 1 || pages > 500) throw badRequest('Demo pages must be a number from 1 to 500.');
  return pages;
}

// Allowed content: [{ seriesId, classId, subjectId, demo }], each an assigned series/class/subject.
async function parseContent(db, items) {
  if (!Array.isArray(items) || items.length > 5000) throw badRequest('Send the allowed content as a list.');
  const keys = new Set(), rows = [];
  for (const item of items) {
    const key = [item?.seriesId, item?.classId, item?.subjectId].join('/');
    if (keys.has(key)) continue;
    keys.add(key);
    rows.push([item.seriesId, item.classId, item.subjectId, item.demo === true]);
  }
  if (!rows.length) return rows;
  const { rows: [{ count }] } = await db.query(
    `SELECT count(*) FROM series_class_subjects s JOIN unnest($1::text[], $2::text[], $3::text[]) AS i(series_id, class_id, subject_id)
       ON s.series_id = i.series_id AND s.class_id = i.class_id AND s.subject_id = i.subject_id`,
    [rows.map(row => row[0]), rows.map(row => row[1]), rows.map(row => row[2])]);
  if (count !== rows.length) throw badRequest('Some subjects are no longer assigned to their class. Refresh and choose again.');
  return rows;
}

const csvCell = value => {
  const textValue = String(value ?? '');
  return `"${(/^[=+@\-\t\r]/.test(textValue) ? "'" : '') + textValue.replaceAll('"', '""')}"`;
};

export function adminAccountRoutes({ pool }) {
  const router = Router();

  router.get('/accounts', async (request, response) => {
    const search = text(request.query.search, 200).toLowerCase();
    const city = text(request.query.city, 100);
    const status = ['active', 'disabled', 'expired'].includes(request.query.status) ? request.query.status : '';
    const size = parseLimit(request.query.size, 20, 100), page = parseLimit(request.query.page, 1, 100000);
    const where = [], values = [];
    if (search) { values.push(`%${search.replace(/[\\%_]/g, '\\$&')}%`); where.push(`(lower(sp.school_name) LIKE $${values.length} OR u.email LIKE $${values.length} OR lower(sp.city) LIKE $${values.length} OR lower(sp.address) LIKE $${values.length} OR lower(sp.contact_name) LIKE $${values.length} OR sp.phone LIKE $${values.length})`); }
    if (city) { values.push(city); where.push(`sp.city = $${values.length}`); }
    if (status === 'active') where.push('u.enabled AND (u.expires_at IS NULL OR u.expires_at > now())');
    if (status === 'disabled') where.push('NOT u.enabled');
    if (status === 'expired') where.push('u.enabled AND u.expires_at <= now()');
    const filter = `WHERE u.role = 'user'${where.length ? ' AND ' + where.join(' AND ') : ''}`;
    const [{ rows }, { rows: [{ count }] }, { rows: cities }] = await Promise.all([
      pool.query(`${ACCOUNT_SELECT} ${filter} ORDER BY lower(sp.school_name), u.email LIMIT ${size} OFFSET ${(page - 1) * size}`, values),
      pool.query(`SELECT count(*) FROM users u JOIN school_profiles sp ON sp.user_id = u.id ${filter}`, values),
      pool.query("SELECT DISTINCT sp.city FROM school_profiles sp JOIN users u ON u.id = sp.user_id WHERE u.role = 'user' AND sp.city <> '' ORDER BY sp.city")
    ]);
    response.set('Cache-Control', 'no-store');
    response.json({ items: rows.map(accountJson), total: count, page, size, cities: cities.map(row => row.city) });
  });

  router.get('/accounts.csv', async (request, response) => {
    const { rows } = await pool.query(`${ACCOUNT_SELECT} WHERE u.role = 'user' ORDER BY lower(sp.school_name)`);
    const content = await pool.query('SELECT user_id, count(*) FROM account_content GROUP BY user_id');
    const counts = new Map(content.rows.map(row => [row.user_id, row.count]));
    const header = ['School Name', 'Login Email', 'Status', 'Address', 'Country', 'Province/Region', 'City', 'Phone', 'Principal/Contact', 'Contact Email', 'Contact Phone', 'Expiry', 'Device Limit', 'Active Sessions', 'Allowed Content', 'Created'];
    const lines = [header, ...rows.map(row => [row.school_name, row.email, statusOf(row), row.address, row.country, row.province, row.city, row.phone, row.contact_name, row.contact_email, row.contact_phone,
      row.expires_at ? new Date(row.expires_at).toISOString() : 'No expiry', row.device_limit ?? 'Unlimited', row.active_sessions,
      row.all_content ? 'All content' : `${counts.get(row.id) || 0} class/subject selections`, new Date(row.created_at).toISOString()])];
    response.set({ 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': 'attachment; filename="maxford-global-schools.csv"', 'Cache-Control': 'no-store' });
    response.send('﻿' + lines.map(line => line.map(csvCell).join(',')).join('\r\n'));
  });

  router.get('/accounts/:id', async (request, response) => {
    if (!UUID.test(request.params.id)) throw notFound('Account not found.');
    const { rows: [row] } = await pool.query(`${ACCOUNT_SELECT} WHERE u.id = $1 AND u.role = 'user'`, [request.params.id]);
    if (!row) throw notFound('Account not found.');
    const { rows: content } = await pool.query('SELECT series_id, class_id, subject_id, demo FROM account_content WHERE user_id = $1', [row.id]);
    response.set('Cache-Control', 'no-store');
    response.json({ ...accountJson(row), content: content.map(item => ({ seriesId: item.series_id, classId: item.class_id, subjectId: item.subject_id, demo: item.demo })) });
  });

  router.post('/accounts', async (request, response) => {
    const body = requireBody(request.body);
    const errors = new FieldErrors();
    const profile = parseSchoolProfile(body, errors);
    const account = parseAccountFields(body, errors);
    checkSchoolPassword(errors, 'password', body.password);
    errors.throwIfAny();
    const passwordHash = await hashPassword(body.password);
    const id = await transaction(pool, async client => {
      await uniqueEmail(client, account.email);
      const content = await parseContent(client, body.content || []);
      const { rows: [user] } = await client.query(
        `INSERT INTO users (role, email, name, password_hash, enabled, expires_at, device_limit, all_content, demo_pages)
         VALUES ('user', $1, $2, $3, $4, $5, $6, $7, $8) RETURNING id`,
        [account.email, profile.schoolName, passwordHash, account.enabled, account.expiresAt, account.deviceLimit, body.allContent === true, parseDemoPages(body.demoPages)]);
      await client.query(
        `INSERT INTO school_profiles (user_id, school_name, description, address, country, province, city, phone, contact_name, contact_email, contact_phone, modules)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)`,
        [user.id, profile.schoolName, profile.description, profile.address, profile.country, profile.province, profile.city, profile.phone, profile.contactName, profile.contactEmail, profile.contactPhone, JSON.stringify(account.modules)]);
      for (const [seriesId, classId, subjectId, demo] of content) {
        await client.query('INSERT INTO account_content (user_id, series_id, class_id, subject_id, demo) VALUES ($1, $2, $3, $4, $5)', [user.id, seriesId, classId, subjectId, demo]);
      }
      return user.id;
    }).catch(error => { if (error.code === '23505') throw conflict('EMAIL_TAKEN', 'This email is already used by another account.', { email: 'This email is already used by another account.' }); throw error; });
    response.status(201).json({ id });
  });

  // School profile and principal/contact, with the login email, status, expiry, device limit and modules.
  router.put('/accounts/:id/profile', async (request, response) => {
    if (!UUID.test(request.params.id)) throw notFound('Account not found.');
    const body = requireBody(request.body);
    const errors = new FieldErrors();
    const profile = parseSchoolProfile(body, errors);
    const account = parseAccountFields(body, errors);
    errors.throwIfAny();
    await transaction(pool, async client => {
      const { rows: [user] } = await client.query("SELECT id, enabled FROM users WHERE id = $1 AND role = 'user' FOR UPDATE", [request.params.id]);
      if (!user) throw notFound('Account not found.');
      await uniqueEmail(client, account.email, user.id);
      await client.query('UPDATE users SET email = $2, name = $3, enabled = $4, expires_at = $5, device_limit = $6, updated_at = now() WHERE id = $1',
        [user.id, account.email, profile.schoolName, account.enabled, account.expiresAt, account.deviceLimit]);
      await client.query(
        `UPDATE school_profiles SET school_name = $2, description = $3, address = $4, country = $5, province = $6, city = $7, phone = $8,
                contact_name = $9, contact_email = $10, contact_phone = $11, modules = $12, updated_at = now() WHERE user_id = $1`,
        [user.id, profile.schoolName, profile.description, profile.address, profile.country, profile.province, profile.city, profile.phone, profile.contactName, profile.contactEmail, profile.contactPhone, JSON.stringify(account.modules)]);
      if (!account.enabled || (account.expiresAt && account.expiresAt <= new Date())) await revokeUserSessions(client, user.id);
    });
    response.json({ ok: true });
  });

  // Allowed content, saved apart from the profile.
  router.put('/accounts/:id/content', async (request, response) => {
    if (!UUID.test(request.params.id)) throw notFound('Account not found.');
    const body = requireBody(request.body);
    await transaction(pool, async client => {
      const { rows: [user] } = await client.query("SELECT id FROM users WHERE id = $1 AND role = 'user' FOR UPDATE", [request.params.id]);
      if (!user) throw notFound('Account not found.');
      const content = await parseContent(client, body.items || []);
      await client.query('UPDATE users SET all_content = $2, demo_pages = $3, updated_at = now() WHERE id = $1', [user.id, body.allContent === true, parseDemoPages(body.demoPages)]);
      await client.query('DELETE FROM account_content WHERE user_id = $1', [user.id]);
      for (const [seriesId, classId, subjectId, demo] of content) {
        await client.query('INSERT INTO account_content (user_id, series_id, class_id, subject_id, demo) VALUES ($1, $2, $3, $4, $5)', [user.id, seriesId, classId, subjectId, demo]);
      }
    });
    response.json({ ok: true });
  });

  // A new password for the account; its devices are signed out.
  router.put('/accounts/:id/password', async (request, response) => {
    if (!UUID.test(request.params.id)) throw notFound('Account not found.');
    const errors = new FieldErrors();
    checkSchoolPassword(errors, 'password', requireBody(request.body).password);
    errors.throwIfAny();
    const hash = await hashPassword(request.body.password);
    await transaction(pool, async client => {
      const { rowCount } = await client.query("UPDATE users SET password_hash = $2, updated_at = now() WHERE id = $1 AND role = 'user'", [request.params.id, hash]);
      if (!rowCount) throw notFound('Account not found.');
      await revokeUserSessions(client, request.params.id);
    });
    response.json({ ok: true });
  });

  router.post('/accounts/status', async (request, response) => {
    const body = requireBody(request.body);
    if (!Array.isArray(body.ids) || !body.ids.length || body.ids.length > 500 || !body.ids.every(id => UUID.test(id)) || typeof body.enabled !== 'boolean') throw badRequest('Choose accounts and a status.');
    await transaction(pool, async client => {
      const { rowCount } = await client.query("UPDATE users SET enabled = $2, updated_at = now() WHERE id = ANY($1::uuid[]) AND role = 'user'", [body.ids, body.enabled]);
      if (rowCount !== new Set(body.ids).size) throw notFound('Some accounts no longer exist. Refresh and try again.');
      if (!body.enabled) await client.query('UPDATE sessions SET revoked_at = now() WHERE user_id = ANY($1::uuid[]) AND revoked_at IS NULL', [body.ids]);
    });
    response.json({ ok: true });
  });

  router.post('/accounts/:id/head-school', async (request, response) => {
    if (!UUID.test(request.params.id)) throw notFound('Account not found.');
    const isHead = await transaction(pool, async client => {
      const { rows: [profile] } = await client.query('SELECT is_head_school FROM school_profiles WHERE user_id = $1 FOR UPDATE', [request.params.id]);
      if (!profile) throw notFound('Account not found.');
      await client.query('UPDATE school_profiles SET is_head_school = false WHERE is_head_school');
      if (!profile.is_head_school) await client.query('UPDATE school_profiles SET is_head_school = true WHERE user_id = $1', [request.params.id]);
      return !profile.is_head_school;
    });
    response.json({ ok: true, isHeadSchool: isHead });
  });

  // Signed-in browser sessions: how many are active now, and signing them all out.
  router.get('/accounts/:id/sessions', async (request, response) => {
    if (!UUID.test(request.params.id)) throw notFound('Account not found.');
    const { rows } = await pool.query(
      `SELECT id, user_agent, ip, created_at, last_seen_at, expires_at FROM sessions WHERE user_id = $1 AND ${ACTIVE_SESSION} ORDER BY last_seen_at DESC`, [request.params.id]);
    response.set('Cache-Control', 'no-store');
    response.json({ active: rows.length, sessions: rows.map(row => ({ id: row.id, userAgent: row.user_agent, ip: row.ip, createdAt: row.created_at, lastSeenAt: row.last_seen_at, expiresAt: row.expires_at })) });
  });

  router.delete('/accounts/:id/sessions', async (request, response) => {
    if (!UUID.test(request.params.id)) throw notFound('Account not found.');
    const { rowCount } = await revokeUserSessions(pool, request.params.id);
    response.json({ ok: true, signedOut: rowCount });
  });

  // Schools from the Excel template (School Name, Address, Username (email), City, Password): the province comes
  // from the city; phone and contact person can be added later through Edit.
  router.post('/accounts/import', async (request, response) => {
    const body = requireBody(request.body);
    if (!Array.isArray(body.schools) || !body.schools.length || body.schools.length > 500) throw badRequest('Import between 1 and 500 schools.');
    const prepared = [];
    const seen = new Set();
    body.schools.forEach((school, index) => {
      const row = index + 2;
      const email = text(school?.email, 200).toLowerCase(), name = text(school?.schoolName, 150), address = text(school?.address, 1000), city = text(school?.city, 100);
      const country = COUNTRIES.includes(school?.country) ? school.country : 'Pakistan';
      const province = provincesOf(country).find(item => citiesOf(country, item).some(value => value.toLowerCase() === city.toLowerCase()));
      if (!name) throw badRequest(`Row ${row}: enter the school name.`);
      if (!EMAIL.test(email) || seen.has(email)) throw badRequest(`Row ${row}: the username must be a valid email used once.`);
      if (!province) throw badRequest(`Row ${row}: “${city}” is not a city in the list. Use a city name such as Lahore or Karachi.`);
      if (typeof school.password !== 'string' || school.password.length < 4 || school.password.length > 200) throw badRequest(`Row ${row}: the password needs at least 4 characters.`);
      seen.add(email);
      prepared.push({ email, name, address, country, province, city: citiesOf(country, province).find(value => value.toLowerCase() === city.toLowerCase()), password: school.password });
    });
    const hashes = [];
    for (const school of prepared) hashes.push(await hashPassword(school.password));
    await transaction(pool, async client => {
      const { rows: taken } = await client.query('SELECT email FROM users WHERE email = ANY($1)', [prepared.map(school => school.email)]);
      if (taken.length) throw conflict('EMAIL_TAKEN', `Already used: ${taken.map(row => row.email).slice(0, 5).join(', ')}${taken.length > 5 ? '…' : ''}`);
      for (const [index, school] of prepared.entries()) {
        const { rows: [user] } = await client.query("INSERT INTO users (role, email, name, password_hash, all_content) VALUES ('user', $1, $2, $3, true) RETURNING id", [school.email, school.name, hashes[index]]);
        await client.query('INSERT INTO school_profiles (user_id, school_name, address, country, province, city) VALUES ($1, $2, $3, $4, $5, $6)', [user.id, school.name, school.address, school.country, school.province, school.city]);
      }
    });
    response.status(201).json({ ok: true, imported: prepared.length });
  });

  return router;
}
