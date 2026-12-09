import { readdirSync, readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { transaction } from './db.js';
import { learningBookMetadata } from '../../src/data/learningCatalog.js';

export const CLASSES = [
  ['play-group', 'Play Group'], ['nursery', 'Nursery'], ['prep', 'Prep'],
  ...Array.from({ length: 8 }, (_, index) => [`class-${index + 1}`, `Class ${index + 1}`])
];
export const SUBJECTS = [
  ['islamiat', 'Islamiat', true], ['urdu', 'Urdu', true], ['english', 'English', false], ['maths', 'Maths', false],
  ['social-studies', 'Social Studies', false], ['history', 'History', false], ['geography', 'Geography', false],
  ['science', 'Science', false], ['computer', 'Computer', false]
];
export const ORIGINAL_SERIES = [['maxford', 'MaxFord Series', 'The Maxford Global early years collection.']];
export const DEFAULT_ORGANIZATION = { name: 'Maxford Global', description: 'Publishing company', email: '', address: '', country: 'Pakistan', state: '', city: '', logo: '', letterHead: '' };

// The books that ship with the app: books/<id>/meta.json, placed in the library by src/data/learningCatalog.js.
export function bundledBooks(booksDir) {
  if (!existsSync(booksDir)) return [];
  return readdirSync(booksDir, { withFileTypes: true }).filter(entry => entry.isDirectory()).flatMap(entry => {
    const file = resolve(booksDir, entry.name, 'meta.json');
    if (!existsSync(file)) return [];
    const meta = JSON.parse(readFileSync(file, 'utf8'));
    const place = learningBookMetadata[meta.id];
    if (!place || !Number.isInteger(meta.pages) || meta.pages < 1) return [];
    return [{ id: meta.id, title: meta.title, pages: meta.pages, ratio: meta.ratio || 0.75, rtl: !!meta.rtl, ...place }];
  });
}

// Idempotent: adds what is missing and never overwrites what an admin has changed (names, titles, assignments).
export async function seed(pool, { booksDir, log = console.log } = {}) {
  const books = bundledBooks(booksDir);
  await transaction(pool, async client => {
    for (const [index, [id, name]] of CLASSES.entries()) {
      await client.query('INSERT INTO classes (id, name, sort) VALUES ($1, $2, $3) ON CONFLICT (id) DO NOTHING', [id, name, index + 1]);
    }
    for (const [id, name, rtl] of SUBJECTS) {
      await client.query('INSERT INTO subjects (id, name, rtl) VALUES ($1, $2, $3) ON CONFLICT DO NOTHING', [id, name, rtl]);
    }
    for (const [id, name, description] of ORIGINAL_SERIES) {
      await client.query('INSERT INTO series (id, name, description, is_original) VALUES ($1, $2, $3, true) ON CONFLICT DO NOTHING', [id, name, description]);
    }
    let added = 0;
    for (const book of books) {
      // a bundled book's own place in the library is assigned the first time it is seen
      const inserted = await client.query(
        `INSERT INTO books (id, title, source, series_id, class_id, subject_id, rtl, status, ratio, published_at)
         VALUES ($1, $2, 'bundled', $3, $4, $5, $6, 'published', $7, now()) ON CONFLICT (id) DO NOTHING RETURNING id`,
        [book.id, book.title, book.seriesId, book.classId, book.subjectId, book.rtl, book.ratio]);
      if (inserted.rowCount) {
        added++;
        await client.query('INSERT INTO series_classes (series_id, class_id) VALUES ($1, $2) ON CONFLICT DO NOTHING', [book.seriesId, book.classId]);
        await client.query('INSERT INTO series_class_subjects (series_id, class_id, subject_id) VALUES ($1, $2, $3) ON CONFLICT DO NOTHING', [book.seriesId, book.classId, book.subjectId]);
      }
      // pages the book has gained since it was first seen are added at its end
      const { rows: [{ count }] } = await client.query('SELECT count(*) FROM book_pages WHERE book_id = $1', [book.id]);
      await client.query(
        `INSERT INTO book_pages (book_id, position, source_page)
         SELECT $1, n, n FROM generate_series($2::int, $3::int) AS n`, [book.id, count + 1, book.pages]);
    }
    await client.query('INSERT INTO app_settings (key, value) VALUES ($1, $2) ON CONFLICT DO NOTHING', ['organization', DEFAULT_ORGANIZATION]);
    log(`Seed complete: ${CLASSES.length} classes, ${SUBJECTS.length} subjects, ${books.length} bundled books (${added} new).`);
  });
}
