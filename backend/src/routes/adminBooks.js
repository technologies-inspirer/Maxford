import { randomUUID } from 'node:crypto';
import { Router } from 'express';
import { booksWithPages, serializeBook } from '../books.js';
import { transaction } from '../db.js';
import { FieldErrors, badRequest, notFound } from '../errors.js';
import { ID, UUID, requireBody, text } from '../validation.js';
import { deleteUnusedAssets, rawBody, readAudio, readImage, storeAsset } from '../uploads.js';
import { normalizeOverlays } from '../../../src/data/overlays.js';

export const MAX_BOOK_PAGES = 2000;

async function lockedBook(client, id) {
  if (!ID.test(id)) throw notFound('Book not found.');
  const { rows: [book] } = await client.query('SELECT * FROM books WHERE id = $1 FOR UPDATE', [id]);
  if (!book) throw notFound('Book not found.');
  return book;
}
const requireUploaded = book => { if (book.source !== 'uploaded') throw badRequest('The pages of a bundled book come with the app and cannot be inserted or removed here. You can still edit its overlays, title and cover.'); };

async function checkLocation(db, errors, body) {
  const seriesId = text(body.seriesId, 120), classId = text(body.classId, 120), subjectId = text(body.subjectId, 120);
  if (!seriesId) errors.add('seriesId', 'Choose a series.');
  if (!classId) errors.add('classId', 'Choose a class.');
  if (!subjectId) errors.add('subjectId', 'Choose a subject.');
  if (seriesId && classId && subjectId) {
    const { rowCount } = await db.query('SELECT 1 FROM series_class_subjects WHERE series_id = $1 AND class_id = $2 AND subject_id = $3', [seriesId, classId, subjectId]);
    if (!rowCount) errors.add('subjectId', 'This subject is not assigned to this class of the series. Assign it in Series & Books first.');
  }
  return { seriesId, classId, subjectId };
}

export function adminBookRoutes({ pool, config }) {
  const router = Router();
  const imageBody = rawBody(config.maxImageBytes);

  router.get('/books', async (request, response) => {
    const values = [], where = [];
    for (const [key, column] of [['seriesId', 'series_id'], ['classId', 'class_id'], ['subjectId', 'subject_id']]) {
      if (request.query[key]) { values.push(String(request.query[key])); where.push(`b.${column} = $${values.length}`); }
    }
    const { rows } = await pool.query(
      `SELECT b.*, (SELECT count(*) FROM book_pages p WHERE p.book_id = b.id) AS page_count FROM books b
        ${where.length ? 'WHERE ' + where.join(' AND ') : ''} ORDER BY lower(b.title)`, values);
    response.set('Cache-Control', 'no-store');
    response.json({ items: rows.map(row => serializeBook(row)) });
  });

  router.get('/books/:id', async (request, response) => {
    if (!ID.test(request.params.id)) throw notFound('Book not found.');
    const { rows } = await pool.query('SELECT * FROM books WHERE id = $1', [request.params.id]);
    if (!rows.length) throw notFound('Book not found.');
    response.set('Cache-Control', 'no-store');
    response.json((await booksWithPages(pool, rows))[0]);
  });

  // A new uploaded book starts as a draft in the chosen series/class/subject; its pages are added one by one.
  router.post('/books', async (request, response) => {
    const body = requireBody(request.body);
    const errors = new FieldErrors();
    const title = text(body.title, 200);
    if (!title || title.length > 200) errors.add('title', 'Enter a title of up to 200 characters.');
    const location = await checkLocation(pool, errors, body);
    errors.throwIfAny();
    const { rows: [subject] } = await pool.query('SELECT rtl FROM subjects WHERE id = $1', [location.subjectId]);
    const id = `book-${randomUUID()}`;
    await pool.query(
      `INSERT INTO books (id, title, source, series_id, class_id, subject_id, rtl, status, created_by) VALUES ($1, $2, 'uploaded', $3, $4, $5, $6, 'draft', $7)`,
      [id, title, location.seriesId, location.classId, location.subjectId, typeof body.rtl === 'boolean' ? body.rtl : !!subject?.rtl, request.user.id]);
    response.status(201).json({ id });
  });

  router.put('/books/:id', async (request, response) => {
    const body = requireBody(request.body);
    const errors = new FieldErrors();
    const title = text(body.title, 200);
    if (!title || title.length > 200) errors.add('title', 'Enter a title of up to 200 characters.');
    const location = await checkLocation(pool, errors, body);
    errors.throwIfAny();
    await transaction(pool, async client => {
      const book = await lockedBook(client, request.params.id);
      await client.query('UPDATE books SET title = $2, series_id = $3, class_id = $4, subject_id = $5, rtl = $6, updated_at = now() WHERE id = $1',
        [book.id, title, location.seriesId, location.classId, location.subjectId, body.rtl === true]);
    });
    response.json({ ok: true });
  });

  router.post('/books/:id/publish', async (request, response) => {
    await transaction(pool, async client => {
      const book = await lockedBook(client, request.params.id);
      const { rows: [{ count }] } = await client.query('SELECT count(*) FROM book_pages WHERE book_id = $1', [book.id]);
      if (!count) throw badRequest('Add at least one page before publishing.');
      await client.query("UPDATE books SET status = 'published', published_at = COALESCE(published_at, now()), updated_at = now() WHERE id = $1", [book.id]);
    });
    response.json({ ok: true });
  });

  router.post('/books/:id/unpublish', async (request, response) => {
    await transaction(pool, async client => {
      const book = await lockedBook(client, request.params.id);
      requireUploaded(book);
      await client.query("UPDATE books SET status = 'draft', updated_at = now() WHERE id = $1", [book.id]);
    });
    response.json({ ok: true });
  });

  router.delete('/books/:id', async (request, response) => {
    await transaction(pool, async client => {
      const book = await lockedBook(client, request.params.id);
      if (book.source !== 'uploaded') throw badRequest('Bundled books come with the app and cannot be deleted here.');
      const { rows } = await client.query('SELECT asset_id, thumb_asset_id, overlays FROM book_pages WHERE book_id = $1', [book.id]);
      await client.query('DELETE FROM books WHERE id = $1', [book.id]);
      const audio = rows.flatMap(row => (row.overlays || []).map(item => item.assetId));
      await deleteUnusedAssets(client, [book.cover_asset_id, ...rows.flatMap(row => [row.asset_id, row.thumb_asset_id]), ...audio]);
    });
    response.json({ ok: true });
  });

  router.put('/books/:id/cover', imageBody, async (request, response) => {
    const image = readImage(request);
    await transaction(pool, async client => {
      const book = await lockedBook(client, request.params.id);
      const asset = await storeAsset(client, image);
      await client.query('UPDATE books SET cover_asset_id = $2, updated_at = now() WHERE id = $1', [book.id, asset.id]);
      await deleteUnusedAssets(client, [book.cover_asset_id]);
    });
    response.json({ ok: true });
  });

  router.delete('/books/:id/cover', async (request, response) => {
    await transaction(pool, async client => {
      const book = await lockedBook(client, request.params.id);
      await client.query('UPDATE books SET cover_asset_id = NULL, updated_at = now() WHERE id = $1', [book.id]);
      await deleteUnusedAssets(client, [book.cover_asset_id]);
    });
    response.json({ ok: true });
  });

  // Inserts one page picture at ?position= (1 = the start; pages count + 1 = the end); later pages move on by one.
  router.post('/books/:id/pages', imageBody, async (request, response) => {
    const image = readImage(request);
    const text = typeof request.query.text === 'string' ? request.query.text.slice(0, 4000) : '';
    const page = await transaction(pool, async client => {
      const book = await lockedBook(client, request.params.id);
      requireUploaded(book);
      const { rows: [{ count }] } = await client.query('SELECT count(*) FROM book_pages WHERE book_id = $1', [book.id]);
      if (count >= MAX_BOOK_PAGES) throw badRequest(`A book can have up to ${MAX_BOOK_PAGES} pages.`);
      const position = request.query.position === undefined ? count + 1 : Number(request.query.position);
      if (!Number.isInteger(position) || position < 1 || position > count + 1) throw badRequest(`Choose a position from 1 to ${count + 1}.`);
      const asset = await storeAsset(client, image);
      await client.query('UPDATE book_pages SET position = position + 1 WHERE book_id = $1 AND position >= $2', [book.id, position]);
      const { rows: [inserted] } = await client.query(
        'INSERT INTO book_pages (book_id, position, asset_id, width, height, text) VALUES ($1, $2, $3, $4, $5, $6) RETURNING id, position',
        [book.id, position, asset.id, image.width, image.height, text]);
      // the book's shape follows its first page
      if (position === 1) await client.query('UPDATE books SET ratio = $2, updated_at = now() WHERE id = $1', [book.id, image.width / image.height]);
      else await client.query('UPDATE books SET updated_at = now() WHERE id = $1', [book.id]);
      return inserted;
    });
    response.status(201).json(page);
  });

  router.put('/books/:id/pages/:pageId/thumbnail', imageBody, async (request, response) => {
    const image = readImage(request);
    if (!UUID.test(request.params.pageId)) throw notFound('Page not found.');
    await transaction(pool, async client => {
      const book = await lockedBook(client, request.params.id);
      const { rows: [page] } = await client.query('SELECT thumb_asset_id FROM book_pages WHERE id = $1 AND book_id = $2', [request.params.pageId, book.id]);
      if (!page) throw notFound('Page not found.');
      const asset = await storeAsset(client, image);
      await client.query('UPDATE book_pages SET thumb_asset_id = $2 WHERE id = $1', [request.params.pageId, asset.id]);
      await deleteUnusedAssets(client, [page.thumb_asset_id]);
    });
    response.json({ ok: true });
  });

  router.delete('/books/:id/pages/:pageId', async (request, response) => {
    if (!UUID.test(request.params.pageId)) throw notFound('Page not found.');
    await transaction(pool, async client => {
      const book = await lockedBook(client, request.params.id);
      requireUploaded(book);
      const { rows: [page] } = await client.query('DELETE FROM book_pages WHERE id = $1 AND book_id = $2 RETURNING position, asset_id, thumb_asset_id, overlays', [request.params.pageId, book.id]);
      if (!page) throw notFound('Page not found.');
      await client.query('UPDATE book_pages SET position = position - 1 WHERE book_id = $1 AND position > $2', [book.id, page.position]);
      const { rows: [first] } = await client.query('SELECT width, height FROM book_pages WHERE book_id = $1 AND position = 1', [book.id]);
      await client.query('UPDATE books SET ratio = COALESCE($2, ratio), updated_at = now() WHERE id = $1', [book.id, first?.width ? first.width / first.height : null]);
      await deleteUnusedAssets(client, [page.asset_id, page.thumb_asset_id, ...(page.overlays || []).map(item => item.assetId)]);
    });
    response.json({ ok: true });
  });

  // A page's overlays (video buttons, QR regions, audio regions, activities) and its narration text.
  router.put('/books/:id/pages/:pageId', async (request, response) => {
    if (!UUID.test(request.params.pageId)) throw notFound('Page not found.');
    const body = requireBody(request.body);
    const { overlays, errors } = normalizeOverlays(body.overlays);
    if (errors.length) throw badRequest(errors.slice(0, 5).join(' '));
    if (body.text !== undefined && (typeof body.text !== 'string' || body.text.length > 4000)) throw badRequest('Keep the page text within 4000 characters.');
    await transaction(pool, async client => {
      const book = await lockedBook(client, request.params.id);
      const { rows: [page] } = await client.query('SELECT overlays FROM book_pages WHERE id = $1 AND book_id = $2 FOR UPDATE', [request.params.pageId, book.id]);
      if (!page) throw notFound('Page not found.');
      const audio = overlays.map(item => item.assetId).filter(Boolean);
      if (audio.length) {
        const { rows } = await client.query("SELECT id FROM assets WHERE id = ANY($1::uuid[]) AND mime LIKE 'audio/%'", [audio]);
        if (rows.length !== new Set(audio).size) throw badRequest('A recording on this page is missing. Upload it again.');
      }
      await client.query('UPDATE book_pages SET overlays = $2, text = COALESCE($3, text) WHERE id = $1', [request.params.pageId, JSON.stringify(overlays), body.text ?? null]);
      await client.query('UPDATE books SET updated_at = now() WHERE id = $1', [book.id]);
      const removed = (page.overlays || []).map(item => item.assetId).filter(id => id && !audio.includes(id));
      await deleteUnusedAssets(client, removed);
    });
    response.json({ ok: true, overlays });
  });

  router.post('/assets/audio', rawBody(config.maxAudioBytes), async (request, response) => {
    const audio = readAudio(request);
    const asset = await storeAsset(pool, audio);
    response.status(201).json({ id: asset.id });
  });

  return router;
}

