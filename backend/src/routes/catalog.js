import { Router } from 'express';
import { allowedStructure, pageLimit, readableBy, readableBook } from '../access.js';
import { assetUrl, booksWithPages } from '../books.js';
import { FieldErrors, notFound } from '../errors.js';
import { requireUser } from '../security/sessions.js';
import { ID, parseSchoolProfile, requireBody, text } from '../validation.js';
import { readImage, rawBody, storeAsset, deleteUnusedAssets } from '../uploads.js';
import { transaction } from '../db.js';

export const libraryCardUrls = rows => Object.fromEntries(rows.map(row => [`${row.kind}:${row.key}`, `${assetUrl(row.asset_id)}`]));

export function catalogRoutes({ pool, config }) {
  const router = Router();
  router.use(requireUser);

  // Everything the signed-in account's library shows: its series, classes, subjects and books, their pages and
  // overlays, the library card pictures and the reading progress.
  router.get('/catalog', async (request, response) => {
    const user = request.user;
    const structure = await allowedStructure(pool, user);
    const allowed = { series: new Set(structure.map(row => row.series_id)), classes: new Set(structure.map(row => row.class_id)), subjects: new Set(structure.map(row => row.subject_id)) };
    const admin = user.role === 'admin';
    const [series, classes, subjects, books, cards, progress] = await Promise.all([
      pool.query('SELECT id, name, description, is_original FROM series ORDER BY is_original DESC, lower(name)'),
      pool.query('SELECT id, name FROM classes ORDER BY sort'),
      pool.query('SELECT id, name, rtl FROM subjects ORDER BY lower(name)'),
      pool.query(`SELECT b.*, ${pageLimit('$1')} AS page_limit FROM books b WHERE ${readableBy('$1')} ${admin ? '' : "AND b.status = 'published'"} ORDER BY b.class_id, b.subject_id, lower(b.title)`, [user.id]),
      pool.query('SELECT kind, key, asset_id FROM library_cards'),
      pool.query('SELECT book_id, page, updated_at FROM reading_progress WHERE user_id = $1 ORDER BY updated_at DESC', [user.id])
    ]);
    response.set('Cache-Control', 'no-store');
    response.json({
      series: series.rows.filter(row => admin || allowed.series.has(row.id)).map(row => ({ id: row.id, name: row.name, description: row.description, isOriginal: row.is_original })),
      classes: classes.rows.filter(row => admin || allowed.classes.has(row.id)),
      subjects: subjects.rows.filter(row => admin || allowed.subjects.has(row.id)),
      structure: structure.map(row => ({ seriesId: row.series_id, classId: row.class_id, subjectId: row.subject_id })),
      books: await booksWithPages(pool, books.rows),
      libraryCards: libraryCardUrls(cards.rows),
      progress: progress.rows.map(row => ({ bookId: row.book_id, page: row.page, updatedAt: row.updated_at }))
    });
  });

  router.put('/progress', async (request, response) => {
    const body = requireBody(request.body);
    const page = Number(body.page);
    if (typeof body.bookId !== 'string' || !ID.test(body.bookId) || !Number.isInteger(page) || page < 1 || page > 5000) return response.status(400).json({ error: { code: 'VALIDATION', message: 'Invalid reading position.' } });
    if (!(await readableBook(pool, request.user.id, body.bookId))) throw notFound('This book is not in your library.');
    await pool.query(
      `INSERT INTO reading_progress (user_id, book_id, page) VALUES ($1, $2, $3)
       ON CONFLICT (user_id, book_id) DO UPDATE SET page = EXCLUDED.page, updated_at = now()`, [request.user.id, body.bookId, page]);
    response.json({ ok: true });
  });

  // My account: the name, and a school account's own profile.
  router.get('/me', async (request, response) => {
    const { rows: [profile] } = await pool.query('SELECT * FROM school_profiles WHERE user_id = $1', [request.user.id]);
    response.set('Cache-Control', 'no-store');
    response.json({
      user: { id: request.user.id, role: request.user.role, email: request.user.email, name: request.user.name },
      school: profile ? schoolProfileJson(profile) : null
    });
  });

  router.put('/me/name', async (request, response) => {
    const name = text(requireBody(request.body).name, 150);
    if (!name || name.length > 150) new FieldErrors().add('name', 'Enter a name of up to 150 characters.').throwIfAny();
    await pool.query('UPDATE users SET name = $2, updated_at = now() WHERE id = $1', [request.user.id, name]);
    response.json({ ok: true, name });
  });

  router.put('/me/school', async (request, response) => {
    const errors = new FieldErrors();
    const profile = parseSchoolProfile(requireBody(request.body), errors);
    errors.throwIfAny();
    const { rowCount } = await pool.query(
      `UPDATE school_profiles SET school_name = $2, description = $3, address = $4, country = $5, province = $6, city = $7, phone = $8,
              contact_name = $9, contact_email = $10, contact_phone = $11, updated_at = now() WHERE user_id = $1`,
      [request.user.id, profile.schoolName, profile.description, profile.address, profile.country, profile.province, profile.city, profile.phone, profile.contactName, profile.contactEmail, profile.contactPhone]);
    if (!rowCount) throw notFound('This account has no school profile.');
    response.json({ ok: true });
  });

  router.put('/me/school/logo', rawBody(config.maxImageBytes), async (request, response) => {
    const image = readImage(request);
    const url = await transaction(pool, async client => {
      const { rows: [profile] } = await client.query('SELECT logo_asset_id FROM school_profiles WHERE user_id = $1 FOR UPDATE', [request.user.id]);
      if (!profile) throw notFound('This account has no school profile.');
      const asset = await storeAsset(client, image);
      await client.query('UPDATE school_profiles SET logo_asset_id = $2, updated_at = now() WHERE user_id = $1', [request.user.id, asset.id]);
      await deleteUnusedAssets(client, [profile.logo_asset_id]);
      return assetUrl(asset.id);
    });
    response.json({ ok: true, logo: url });
  });

  router.delete('/me/school/logo', async (request, response) => {
    await transaction(pool, async client => {
      const { rows: [profile] } = await client.query('SELECT logo_asset_id FROM school_profiles WHERE user_id = $1 FOR UPDATE', [request.user.id]);
      if (!profile) throw notFound('This account has no school profile.');
      await client.query('UPDATE school_profiles SET logo_asset_id = NULL, updated_at = now() WHERE user_id = $1', [request.user.id]);
      await deleteUnusedAssets(client, [profile.logo_asset_id]);
    });
    response.json({ ok: true });
  });

  return router;
}

export function schoolProfileJson(row) {
  return {
    schoolName: row.school_name, description: row.description, address: row.address, country: row.country, province: row.province,
    city: row.city, phone: row.phone, contactName: row.contact_name, contactEmail: row.contact_email, contactPhone: row.contact_phone,
    modules: row.modules, loginPrefix: row.login_prefix, principals: row.principals, isHeadSchool: row.is_head_school,
    logo: row.logo_asset_id ? assetUrl(row.logo_asset_id) : ''
  };
}
