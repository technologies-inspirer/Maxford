import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { SCHOOL, png, startTestServer } from './helpers.js';

// What a school account may open: only published books of the series/class/subjects it was given, enforced by
// the server on the catalog, the page pictures, the covers and the reading progress.
let t, admin, seriesId, englishBook, mathsBook, draftBook;
before(async () => {
  t = await startTestServer('access');
  await t.createUser({ email: 'admin@test.pk', role: 'admin' });
  admin = t.client();
  await admin.login('admin@test.pk');

  seriesId = (await admin.post('/api/admin/series', { name: 'Access Series' })).data.id;
  await admin.put(`/api/admin/series/${seriesId}/classes`, { classIds: ['class-1'] });
  await admin.put(`/api/admin/series/${seriesId}/classes/class-1/subjects`, { subjectIds: ['english', 'maths', 'science'] });
  const book = async (title, subjectId, publish = true) => {
    const { data: { id } } = await admin.post('/api/admin/books', { title, seriesId, classId: 'class-1', subjectId });
    await admin.request('POST', `/api/admin/books/${id}/pages`, { body: png(8, 8), headers: { 'Content-Type': 'image/png' } });
    if (publish) await admin.post(`/api/admin/books/${id}/publish`, {});
    return id;
  };
  englishBook = await book('English 1', 'english');
  mathsBook = await book('Maths 1', 'maths');
  draftBook = await book('Science draft', 'science', false);
});
after(async () => { await t?.close(); });

async function school(email, content, allContent = false) {
  const created = await admin.post('/api/admin/accounts', { ...SCHOOL, email, password: 'school-pass-1', allContent, content });
  assert.equal(created.status, 201, JSON.stringify(created.data));
  const browser = t.client();
  await browser.login(email, 'school-pass-1');
  return { id: created.data.id, browser };
}

test('a school sees only its allowed books, and only published ones', async () => {
  const { browser } = await school('english-only@test.pk', [{ seriesId, classId: 'class-1', subjectId: 'english' }]);
  const catalog = (await browser.get('/api/catalog')).data;
  assert.deepEqual(catalog.books.map(book => book.id), [englishBook]);
  assert.deepEqual(catalog.series.map(series => series.id), [seriesId]);
  assert.deepEqual(catalog.subjects.map(subject => subject.id), ['english']);

  assert.equal((await browser.get(`/api/files/books/${englishBook}/pages/1`)).status, 200);
  assert.equal((await browser.get(`/api/files/books/${mathsBook}/pages/1`)).status, 404);
  assert.equal((await browser.get(`/api/files/books/${mathsBook}/cover`)).status, 404);
  assert.equal((await browser.get(`/api/files/books/maxford-global-qaida-3-urdu/cover`)).status, 404);
  assert.equal((await browser.put('/api/progress', { bookId: mathsBook, page: 1 })).status, 404);
  assert.equal((await browser.put('/api/progress', { bookId: englishBook, page: 1 })).status, 200);
});

test('all content still hides drafts', async () => {
  const { browser } = await school('everything@test.pk', [], true);
  const ids = (await browser.get('/api/catalog')).data.books.map(book => book.id);
  assert.ok(ids.includes(englishBook) && ids.includes(mathsBook));
  assert.ok(ids.includes('maxford-global-qaida-4-english'), 'bundled books are included');
  assert.ok(!ids.includes(draftBook));
  assert.equal((await browser.get(`/api/files/books/${draftBook}/pages/1`)).status, 404);
});

test('changing allowed content applies at once; saved apart from the profile', async () => {
  const { id, browser } = await school('changing@test.pk', [{ seriesId, classId: 'class-1', subjectId: 'english' }]);
  assert.equal((await admin.put(`/api/admin/accounts/${id}/content`, { allContent: false, items: [{ seriesId, classId: 'class-1', subjectId: 'maths' }] })).status, 200);
  const ids = (await browser.get('/api/catalog')).data.books.map(book => book.id);
  assert.deepEqual(ids, [mathsBook]);
  assert.equal((await browser.get(`/api/files/books/${englishBook}/pages/1`)).status, 404);

  const account = (await admin.get(`/api/admin/accounts/${id}`)).data;
  assert.deepEqual(account.content, [{ seriesId, classId: 'class-1', subjectId: 'maths', demo: false }]);

  const invalid = await admin.put(`/api/admin/accounts/${id}/content`, { items: [{ seriesId, classId: 'class-2', subjectId: 'maths' }] });
  assert.equal(invalid.status, 400, 'only assigned series/class/subjects can be given');
});

test('unpublishing hides a book from schools again', async () => {
  const { browser } = await school('unpublish@test.pk', [{ seriesId, classId: 'class-1', subjectId: 'english' }]);
  await admin.post(`/api/admin/books/${englishBook}/unpublish`, {});
  assert.equal((await browser.get(`/api/files/books/${englishBook}/pages/1`)).status, 404);
  await admin.post(`/api/admin/books/${englishBook}/publish`, {});
  assert.equal((await browser.get(`/api/files/books/${englishBook}/pages/1`)).status, 200);
});

test('a demo selection opens only the first pages of its books', async () => {
  const { data: { id: bookId } } = await admin.post('/api/admin/books', { title: 'Long Science', seriesId, classId: 'class-1', subjectId: 'science' });
  for (let n = 0; n < 3; n++) await admin.request('POST', `/api/admin/books/${bookId}/pages`, { body: png(8 + n, 8), headers: { 'Content-Type': 'image/png' } });
  await admin.post(`/api/admin/books/${bookId}/publish`, {});
  const { id, browser } = await school('demo@test.pk', []);
  const selection = { seriesId, classId: 'class-1', subjectId: 'science' };
  assert.equal((await admin.put(`/api/admin/accounts/${id}/content`, { demoPages: 2, items: [{ ...selection, demo: true }] })).status, 200);

  const book = (await browser.get('/api/catalog')).data.books.find(item => item.id === bookId);
  assert.equal(book.demo, true);
  assert.deepEqual(book.pages.map(page => [!!page.locked, !!page.url]), [[false, true], [false, true], [true, false]]);
  assert.equal((await browser.get(`/api/files/books/${bookId}/pages/2`)).status, 200);
  assert.equal((await browser.get(`/api/files/books/${bookId}/pages/3`)).status, 404);
  assert.equal((await browser.get(`/api/files/books/${bookId}/thumbs/3`)).status, 404);

  const account = (await admin.get(`/api/admin/accounts/${id}`)).data;
  assert.equal(account.demoPages, 2);
  assert.deepEqual(account.content, [{ ...selection, demo: true }]);
  assert.equal((await admin.put(`/api/admin/accounts/${id}/content`, { demoPages: 0, items: [] })).status, 400);

  await admin.put(`/api/admin/accounts/${id}/content`, { demoPages: 2, items: [selection] });
  assert.equal((await browser.get(`/api/files/books/${bookId}/pages/3`)).status, 200, 'a full selection opens every page');
});

test('files are not served without a session', async () => {
  assert.equal((await t.client().get(`/api/files/books/${englishBook}/pages/1`)).status, 401);
});

test('page responses are private and revalidated', async () => {
  const { browser } = await school('cache@test.pk', [], true);
  const first = await browser.get(`/api/files/books/${englishBook}/pages/1`);
  assert.equal(first.headers.get('cache-control'), 'private, no-cache');
  const again = await browser.get(`/api/files/books/${englishBook}/pages/1`, { headers: { 'If-None-Match': first.headers.get('etag') } });
  assert.equal(again.status, 304);
});
