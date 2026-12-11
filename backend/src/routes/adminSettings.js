import { Router } from 'express';
import { readableBy } from '../access.js';
import { assetUrl } from '../books.js';
import { transaction } from '../db.js';
import { FieldErrors, badRequest } from '../errors.js';
import { EMAIL, ID, requireBody, text } from '../validation.js';
import { deleteUnusedAssets, rawBody, readImage, storeAsset } from '../uploads.js';
import { DEFAULT_ORGANIZATION } from '../seed.js';
import { libraryCardUrls } from './catalog.js';

export async function organization(db) {
  const { rows: [row] } = await db.query("SELECT value FROM app_settings WHERE key = 'organization'");
  const value = { ...DEFAULT_ORGANIZATION, ...(row?.value || {}) };
  return { ...value, logo: value.logoAssetId ? assetUrl(value.logoAssetId) : '', letterHead: value.letterHeadAssetId ? assetUrl(value.letterHeadAssetId) : '' };
}

export function adminSettingsRoutes({ pool, config }) {
  const router = Router();

  // Dashboard figures, all counted from the saved data.
  router.get('/stats', async (request, response) => {
    const { rows: [stats] } = await pool.query(`
      SELECT
        (SELECT count(*) FROM users WHERE role = 'user') AS accounts,
        (SELECT count(*) FROM users WHERE role = 'user' AND enabled AND (expires_at IS NULL OR expires_at > now())) AS active_accounts,
        (SELECT count(*) FROM books) AS books,
        (SELECT count(*) FROM books WHERE status = 'published') AS published_books,
        (SELECT count(*) FROM sessions s JOIN users u ON u.id = s.user_id WHERE u.role = 'user' AND s.revoked_at IS NULL AND s.expires_at > now()) AS signed_in_sessions,
        (SELECT count(*) FROM users u CROSS JOIN books b
          WHERE u.role = 'user' AND u.enabled AND (u.expires_at IS NULL OR u.expires_at > now()) AND ${readableBy('u.id')}) AS assigned_access`);
    response.set('Cache-Control', 'no-store');
    response.json({
      accounts: stats.accounts, activeAccounts: stats.active_accounts, books: stats.books, publishedBooks: stats.published_books,
      assignedAccess: stats.assigned_access, signedInSessions: stats.signed_in_sessions
    });
  });

  router.get('/organization', async (request, response) => {
    response.set('Cache-Control', 'no-store');
    response.json(await organization(pool));
  });

  router.put('/organization', async (request, response) => {
    const body = requireBody(request.body);
    const fields = Object.fromEntries(['name', 'description', 'email', 'address', 'country', 'state', 'city'].map(key => [key, text(body[key], key === 'description' || key === 'address' ? 1000 : 150)]));
    const errors = new FieldErrors();
    if (!fields.name || fields.name.length > 150) errors.add('name', 'Enter an organization name of up to 150 characters.');
    if (fields.email && !EMAIL.test(fields.email)) errors.add('email', 'Enter a valid email address.');
    for (const key of ['description', 'address']) if (fields[key].length > 1000) errors.add(key, 'Use at most 1000 characters.');
    for (const key of ['country', 'state', 'city']) if (fields[key].length > 100) errors.add(key, 'Use at most 100 characters.');
    errors.throwIfAny();
    await pool.query(
      `INSERT INTO app_settings (key, value) VALUES ('organization', $1)
       ON CONFLICT (key) DO UPDATE SET value = app_settings.value || EXCLUDED.value, updated_at = now()`, [fields]);
    response.json(await organization(pool));
  });

  router.put('/organization/:kind', rawBody(config.maxImageBytes), async (request, response) => {
    const kind = { logo: 'logoAssetId', letterHead: 'letterHeadAssetId' }[request.params.kind];
    if (!kind) throw badRequest('Choose Logo or Letter Head.');
    const image = readImage(request);
    await transaction(pool, async client => {
      const { rows: [row] } = await client.query("SELECT value FROM app_settings WHERE key = 'organization' FOR UPDATE");
      const asset = await storeAsset(client, image);
      await client.query(
        `INSERT INTO app_settings (key, value) VALUES ('organization', $1)
         ON CONFLICT (key) DO UPDATE SET value = app_settings.value || EXCLUDED.value, updated_at = now()`, [{ [kind]: asset.id }]);
      await deleteUnusedAssets(client, [row?.value?.[kind]]);
    });
    response.json(await organization(pool));
  });

  router.delete('/organization/:kind', async (request, response) => {
    const kind = { logo: 'logoAssetId', letterHead: 'letterHeadAssetId' }[request.params.kind];
    if (!kind) throw badRequest('Choose Logo or Letter Head.');
    await transaction(pool, async client => {
      const { rows: [row] } = await client.query("SELECT value FROM app_settings WHERE key = 'organization' FOR UPDATE");
      if (!row?.value?.[kind]) return;
      await client.query("UPDATE app_settings SET value = value - $1::text, updated_at = now() WHERE key = 'organization'", [kind]);
      await deleteUnusedAssets(client, [row.value[kind]]);
    });
    response.json(await organization(pool));
  });

  // Library card pictures: kind 'class' with a class id, or 'subject' with class/subject.
  router.get('/library-cards', async (request, response) => {
    const { rows } = await pool.query('SELECT kind, key, asset_id FROM library_cards');
    response.set('Cache-Control', 'no-store');
    response.json(libraryCardUrls(rows));
  });

  const cardKey = request => {
    const { kind } = request.params, key = request.params[0] ?? request.params.key;
    const parts = String(key || '').split('/');
    if (kind === 'class' && parts.length === 1 && ID.test(parts[0])) return { kind, key: parts[0] };
    if (kind === 'subject' && parts.length === 2 && parts.every(part => ID.test(part))) return { kind, key: parts.join('/') };
    throw badRequest('Choose a class card, or a subject card of a class.');
  };

  router.put('/library-cards/:kind/*key', rawBody(config.maxImageBytes), async (request, response) => {
    request.params.key = [].concat(request.params.key).join('/');
    const { kind, key } = cardKey(request);
    const image = readImage(request);
    await transaction(pool, async client => {
      const { rows: [old] } = await client.query('SELECT asset_id FROM library_cards WHERE kind = $1 AND key = $2 FOR UPDATE', [kind, key]);
      const asset = await storeAsset(client, image);
      await client.query(
        `INSERT INTO library_cards (kind, key, asset_id) VALUES ($1, $2, $3)
         ON CONFLICT (kind, key) DO UPDATE SET asset_id = EXCLUDED.asset_id, updated_at = now()`, [kind, key, asset.id]);
      await deleteUnusedAssets(client, [old?.asset_id]);
    });
    response.json({ ok: true });
  });

  router.delete('/library-cards/:kind/*key', async (request, response) => {
    request.params.key = [].concat(request.params.key).join('/');
    const { kind, key } = cardKey(request);
    await transaction(pool, async client => {
      const { rows: [old] } = await client.query('DELETE FROM library_cards WHERE kind = $1 AND key = $2 RETURNING asset_id', [kind, key]);
      await deleteUnusedAssets(client, [old?.asset_id]);
    });
    response.json({ ok: true });
  });

  return router;
}
