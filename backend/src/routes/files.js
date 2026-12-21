import { createDecipheriv, createHash } from 'node:crypto';
import { readFile, stat } from 'node:fs/promises';
import { resolve } from 'node:path';
import { Router } from 'express';
import { pageLimit, readableBook, readableBy } from '../access.js';
import { notFound } from '../errors.js';
import { requireUser } from '../security/sessions.js';
import { ID, UUID } from '../validation.js';

// Book pages, covers and other pictures, each only to an account allowed to see it. Responses may be kept by the
// browser (private) but are checked with the server every time (no-cache + ETag), so a withdrawn permission
// applies at once while unchanged pictures are not downloaded again.
export function fileRoutes({ pool, config }) {
  const router = Router();
  router.use(requireUser);

  const send = (request, response, { body, mime, etag }) => {
    response.set({ 'Cache-Control': 'private, no-cache', ETag: `"${etag}"`, 'Content-Type': mime, 'X-Content-Type-Options': 'nosniff' });
    if (request.get('if-none-match') === `"${etag}"`) return response.status(304).end();
    response.send(body);
  };
  const sendAsset = async (request, response, id) => {
    const { rows: [asset] } = await pool.query('SELECT mime, data, encode(sha256, \'hex\') AS hash FROM assets WHERE id = $1', [id]);
    if (!asset) throw notFound('This picture is no longer available.');
    send(request, response, { body: asset.data, mime: asset.mime, etag: asset.hash });
  };

  // A bundled book's page file: books/<id>/pNNN.jpg when it is on this machine, else the locked pNNN.jpg.enc opened
  // with the book key (AES-256-GCM: 12-byte IV, then the ciphertext and its tag; see tools/lock_books.py).
  const bundledFile = async (bookId, name) => {
    const plain = resolve(config.booksDir, bookId, name);
    if (!plain.startsWith(config.booksDir)) return null;
    const info = await stat(plain).catch(() => null);
    if (info) return { body: await readFile(plain), etag: `${info.size}-${info.mtimeMs}` };
    if (!config.bookKey) return null;
    const locked = await readFile(plain + '.enc').catch(() => null);
    if (!locked || locked.length < 29) return null;
    const decipher = createDecipheriv('aes-256-gcm', config.bookKey, locked.subarray(0, 12));
    decipher.setAuthTag(locked.subarray(locked.length - 16));
    try {
      const body = Buffer.concat([decipher.update(locked.subarray(12, locked.length - 16)), decipher.final()]);
      return { body, etag: createHash('sha1').update(locked.subarray(0, 12)).digest('hex') };
    } catch {
      console.error(`Book page ${bookId}/${name}: the book key does not open it.`);
      return null;
    }
  };

  const pageOf = async (request, kind) => {
    const { bookId } = request.params, position = Number(request.params.position);
    if (!ID.test(bookId) || !Number.isInteger(position) || position < 1) throw notFound();
    const book = await readableBook(pool, request.user.id, bookId);
    if (!book) throw notFound('This book is not in your library.');
    if (book.page_limit != null && position > book.page_limit) throw notFound('This page is in the full book, not in the demo.');
    const { rows: [page] } = await pool.query('SELECT source_page, asset_id, thumb_asset_id FROM book_pages WHERE book_id = $1 AND position = $2', [bookId, position]);
    if (!page) throw notFound('This page does not exist.');
    return { book, page, kind };
  };

  router.get('/books/:bookId/pages/:position', async (request, response) => {
    const { book, page } = await pageOf(request);
    if (page.asset_id) return sendAsset(request, response, page.asset_id);
    const file = await bundledFile(book.id, `p${String(page.source_page).padStart(3, '0')}.jpg`);
    if (!file) throw notFound('This page’s picture is not on the server (or the book key is missing).');
    send(request, response, { ...file, mime: 'image/jpeg' });
  });

  router.get('/books/:bookId/thumbs/:position', async (request, response) => {
    const { page } = await pageOf(request);
    if (!page.thumb_asset_id) throw notFound();
    await sendAsset(request, response, page.thumb_asset_id);
  });

  router.get('/books/:bookId/cover', async (request, response) => {
    const { bookId } = request.params;
    if (!ID.test(bookId)) throw notFound();
    const book = await readableBook(pool, request.user.id, bookId);
    if (!book) throw notFound('This book is not in your library.');
    if (book.cover_asset_id) return sendAsset(request, response, book.cover_asset_id);
    if (book.source === 'bundled') {
      const file = await bundledFile(book.id, 'cover.jpg');
      if (file) return send(request, response, { ...file, mime: 'image/jpeg' });
    }
    // an uploaded book without its own cover shows its first page
    const { rows: [first] } = await pool.query('SELECT asset_id FROM book_pages WHERE book_id = $1 ORDER BY position LIMIT 1', [book.id]);
    if (!first?.asset_id) throw notFound('This book has no cover yet.');
    await sendAsset(request, response, first.asset_id);
  });

  // Library card pictures, the organisation's and the account's own school pictures, and recordings on pages
  // the account can read.
  router.get('/assets/:id', async (request, response) => {
    const { id } = request.params;
    if (!UUID.test(id)) throw notFound();
    const { rows: [visible] } = await pool.query(
      `SELECT 1 FROM assets a WHERE a.id = $2 AND (
         EXISTS (SELECT 1 FROM users ru WHERE ru.id = $1 AND ru.role = 'admin')
         OR EXISTS (SELECT 1 FROM library_cards c WHERE c.asset_id = a.id)
         OR EXISTS (SELECT 1 FROM school_profiles s WHERE s.logo_asset_id = a.id AND s.user_id = $1)
         OR EXISTS (SELECT 1 FROM app_settings st WHERE st.key = 'organization' AND a.id::text IN (st.value->>'logoAssetId', st.value->>'letterHeadAssetId'))
         OR EXISTS (SELECT 1 FROM book_pages p JOIN books b ON b.id = p.book_id
                     WHERE p.overlays @> jsonb_build_array(jsonb_build_object('assetId', a.id::text)) AND ${readableBy('$1')}
                       AND p.position <= COALESCE(${pageLimit('$1')}, p.position)))`,
      [request.user.id, id]);
    if (!visible) throw notFound('This file is not available to your account.');
    await sendAsset(request, response, id);
  });

  return router;
}
