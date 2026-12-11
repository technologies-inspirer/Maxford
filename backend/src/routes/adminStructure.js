import { randomUUID } from 'node:crypto';
import { Router } from 'express';
import { transaction } from '../db.js';
import { FieldErrors, badRequest, conflict, notFound } from '../errors.js';
import { ID, requireBody, text } from '../validation.js';

const slug = name => name.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60);

export async function structure(db) {
  const [series, classes, subjects, seriesClasses, assigned, books] = await Promise.all([
    db.query('SELECT id, name, description, is_original, created_at FROM series ORDER BY is_original DESC, lower(name)'),
    db.query('SELECT id, name FROM classes ORDER BY sort'),
    db.query('SELECT id, name, rtl FROM subjects ORDER BY lower(name)'),
    db.query('SELECT series_id, class_id FROM series_classes'),
    db.query('SELECT series_id, class_id, subject_id FROM series_class_subjects'),
    db.query('SELECT series_id, class_id, subject_id, count(*) FROM books GROUP BY 1, 2, 3')
  ]);
  return {
    series: series.rows.map(row => ({ id: row.id, name: row.name, description: row.description, isOriginal: row.is_original, createdAt: row.created_at })),
    classes: classes.rows,
    subjects: subjects.rows,
    seriesClasses: seriesClasses.rows.map(row => ({ seriesId: row.series_id, classId: row.class_id })),
    seriesClassSubjects: assigned.rows.map(row => ({ seriesId: row.series_id, classId: row.class_id, subjectId: row.subject_id })),
    bookCounts: books.rows.map(row => ({ seriesId: row.series_id, classId: row.class_id, subjectId: row.subject_id, count: row.count }))
  };
}

export function adminStructureRoutes({ pool }) {
  const router = Router();

  router.get('/structure', async (request, response) => {
    response.set('Cache-Control', 'no-store');
    response.json(await structure(pool));
  });

  router.post('/series', async (request, response) => {
    const body = requireBody(request.body);
    const name = text(body.name, 100), description = text(body.description, 500);
    const errors = new FieldErrors();
    if (!name || name.length > 100) errors.add('name', 'Enter a series name of up to 100 characters.');
    if (description.length > 500) errors.add('description', 'Use at most 500 characters.');
    errors.throwIfAny();
    const id = `${slug(name) || 'series'}-${randomUUID().slice(0, 8)}`;
    try {
      await pool.query('INSERT INTO series (id, name, description) VALUES ($1, $2, $3)', [id, name, description]);
    } catch (error) {
      if (error.code === '23505') throw conflict('NAME_TAKEN', 'A series with this name already exists.', { name: 'A series with this name already exists.' });
      throw error;
    }
    response.status(201).json({ id, name, description });
  });

  router.post('/subjects', async (request, response) => {
    const body = requireBody(request.body);
    const name = text(body.name, 100);
    if (!name || name.length > 100) new FieldErrors().add('name', 'Enter a subject name of up to 100 characters.').throwIfAny();
    const id = `${slug(name) || 'subject'}-${randomUUID().slice(0, 8)}`;
    try {
      await pool.query('INSERT INTO subjects (id, name, rtl) VALUES ($1, $2, $3)', [id, name, body.rtl === true]);
    } catch (error) {
      if (error.code === '23505') throw conflict('NAME_TAKEN', 'A subject with this name already exists.', { name: 'A subject with this name already exists.' });
      throw error;
    }
    response.status(201).json({ id, name, rtl: body.rtl === true });
  });

  // The classes of a series (replaces the list). A class that still has books cannot be removed: move or delete
  // its books first, so no book disappears from the libraries by accident.
  router.put('/series/:seriesId/classes', async (request, response) => {
    const { seriesId } = request.params;
    const classIds = requireBody(request.body).classIds;
    if (!ID.test(seriesId) || !Array.isArray(classIds) || !classIds.every(id => typeof id === 'string' && ID.test(id))) throw badRequest('Choose valid classes.');
    await transaction(pool, async client => {
      if (!(await client.query('SELECT 1 FROM series WHERE id = $1 FOR UPDATE', [seriesId])).rowCount) throw notFound('Series not found.');
      const wanted = [...new Set(classIds)];
      const { rows: known } = await client.query('SELECT id FROM classes WHERE id = ANY($1)', [wanted]);
      if (known.length !== wanted.length) throw badRequest('Some classes no longer exist. Refresh and try again.');
      const { rows: blocked } = await client.query(
        `SELECT c.name, count(*) FROM books b JOIN classes c ON c.id = b.class_id WHERE b.series_id = $1 AND NOT (b.class_id = ANY($2)) GROUP BY c.name`, [seriesId, wanted]);
      if (blocked.length) throw conflict('HAS_BOOKS', `${blocked.map(row => `${row.name} (${row.count} book${row.count === 1 ? '' : 's'})`).join(', ')} still ${blocked.length === 1 ? 'has' : 'have'} books in this series. Move or delete those books first.`);
      await client.query('DELETE FROM series_classes WHERE series_id = $1 AND NOT (class_id = ANY($2))', [seriesId, wanted]);
      for (const classId of wanted) await client.query('INSERT INTO series_classes (series_id, class_id) VALUES ($1, $2) ON CONFLICT DO NOTHING', [seriesId, classId]);
    });
    response.json({ ok: true });
  });

  // The subjects of a series' class (replaces the list); a subject with books in it stays.
  router.put('/series/:seriesId/classes/:classId/subjects', async (request, response) => {
    const { seriesId, classId } = request.params;
    const subjectIds = requireBody(request.body).subjectIds;
    if (!ID.test(seriesId) || !ID.test(classId) || !Array.isArray(subjectIds) || !subjectIds.every(id => typeof id === 'string' && ID.test(id))) throw badRequest('Choose valid subjects.');
    await transaction(pool, async client => {
      if (!(await client.query('SELECT 1 FROM series_classes WHERE series_id = $1 AND class_id = $2 FOR UPDATE', [seriesId, classId])).rowCount) throw badRequest('Assign this class to the series first.');
      const wanted = [...new Set(subjectIds)];
      const { rows: known } = await client.query('SELECT id FROM subjects WHERE id = ANY($1)', [wanted]);
      if (known.length !== wanted.length) throw badRequest('Some subjects no longer exist. Refresh and try again.');
      const { rows: blocked } = await client.query(
        `SELECT s.name, count(*) FROM books b JOIN subjects s ON s.id = b.subject_id WHERE b.series_id = $1 AND b.class_id = $2 AND NOT (b.subject_id = ANY($3)) GROUP BY s.name`, [seriesId, classId, wanted]);
      if (blocked.length) throw conflict('HAS_BOOKS', `${blocked.map(row => `${row.name} (${row.count} book${row.count === 1 ? '' : 's'})`).join(', ')} still ${blocked.length === 1 ? 'has' : 'have'} books here. Move or delete those books first.`);
      await client.query('DELETE FROM series_class_subjects WHERE series_id = $1 AND class_id = $2 AND NOT (subject_id = ANY($3))', [seriesId, classId, wanted]);
      for (const subjectId of wanted) await client.query('INSERT INTO series_class_subjects (series_id, class_id, subject_id) VALUES ($1, $2, $3) ON CONFLICT DO NOTHING', [seriesId, classId, subjectId]);
    });
    response.json({ ok: true });
  });

  return router;
}
