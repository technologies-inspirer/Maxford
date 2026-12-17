import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { SCHOOL, png, startTestServer } from './helpers.js';

let t, admin;
before(async () => {
  t = await startTestServer('admin');
  await t.createUser({ email: 'admin@test.pk', role: 'admin' });
  admin = t.client();
  assert.equal((await admin.login('admin@test.pk')).status, 200);
});
after(async () => { await t?.close(); });

const newSchool = (extra = {}) => admin.post('/api/admin/accounts', { ...SCHOOL, email: `s${Math.random().toString(36).slice(2, 8)}@test.pk`, password: 'school-pass-1', ...extra });

test('creating a school checks every field and marks the wrong ones', async () => {
  const result = await admin.post('/api/admin/accounts', { schoolName: '', email: 'bad', password: 'x', province: 'Punjab', city: 'Karachi', phone: 'abc', deviceLimit: 0 });
  assert.equal(result.status, 400);
  for (const field of ['schoolName', 'email', 'password', 'address', 'city', 'phone', 'contactName', 'deviceLimit']) {
    assert.ok(result.data.error.fields[field], `${field} is marked`);
  }
});

test('create, read, edit profile, duplicate email', async () => {
  const created = await newSchool({ email: 'green@test.pk', deviceLimit: 3, expiresAt: '2099-06-30T23:59', timezoneOffset: -300 });
  assert.equal(created.status, 201);
  const account = (await admin.get(`/api/admin/accounts/${created.data.id}`)).data;
  assert.equal(account.schoolName, 'Green Valley School');
  assert.equal(account.city, 'Lahore');
  assert.equal(account.deviceLimit, 3);
  assert.equal(new Date(account.expiresAt).toISOString(), '2099-06-30T18:59:00.000Z', 'expiry is the local time the admin chose (UTC+5)');

  const duplicate = await newSchool({ email: 'GREEN@test.pk' });
  assert.equal(duplicate.status, 409);
  assert.ok(duplicate.data.error.fields.email);

  const edited = await admin.put(`/api/admin/accounts/${created.data.id}/profile`, { ...SCHOOL, email: 'green@test.pk', city: 'Multan', deviceLimit: 'unlimited' });
  assert.equal(edited.status, 200);
  const after = (await admin.get(`/api/admin/accounts/${created.data.id}`)).data;
  assert.equal(after.city, 'Multan');
  assert.equal(after.deviceLimit, null);
  assert.equal(after.expiresAt, null);
});

test('disabling an account signs it out; sessions can be listed and all signed out', async () => {
  const { data: { id } } = await newSchool({ email: 'sessions@test.pk', allContent: true });
  const a = t.client(), b = t.client();
  await a.login('sessions@test.pk', 'school-pass-1');
  await b.login('sessions@test.pk', 'school-pass-1');
  const list = await admin.get(`/api/admin/accounts/${id}/sessions`);
  assert.equal(list.data.active, 2);

  const out = await admin.delete(`/api/admin/accounts/${id}/sessions`);
  assert.equal(out.data.signedOut, 2);
  assert.equal((await a.get('/api/catalog')).status, 401);

  await a.login('sessions@test.pk', 'school-pass-1');
  assert.equal((await admin.post('/api/admin/accounts/status', { ids: [id], enabled: false })).status, 200);
  assert.equal((await a.get('/api/catalog')).status, 401);
  assert.equal((await a.login('sessions@test.pk', 'school-pass-1')).data.error.code, 'ACCOUNT_DISABLED');
});

test('a password reset by the admin signs the school out', async () => {
  const { data: { id } } = await newSchool({ email: 'reset@test.pk' });
  const a = t.client();
  await a.login('reset@test.pk', 'school-pass-1');
  assert.equal((await admin.put(`/api/admin/accounts/${id}/password`, { password: '123' })).status, 400);
  assert.equal((await admin.put(`/api/admin/accounts/${id}/password`, { password: '1234' })).status, 200);
  assert.equal((await t.client().login('reset@test.pk', '1234')).status, 200);
  await a.login('reset@test.pk', '1234');
  assert.equal((await admin.put(`/api/admin/accounts/${id}/password`, { password: 'brand-new-pass' })).status, 200);
  assert.equal((await a.get('/api/auth/session')).data.user, null);
  assert.equal((await t.client().login('reset@test.pk', 'brand-new-pass')).status, 200);
});

test('list, search, filters and CSV', async () => {
  await newSchool({ email: 'csv@test.pk', schoolName: '=HYPERLINK("x")' });
  const list = await admin.get('/api/admin/accounts?search=hyperlink');
  assert.equal(list.data.total, 1);
  assert.ok(list.data.cities.includes('Lahore'));
  const csv = await admin.get('/api/admin/accounts.csv');
  assert.equal(csv.status, 200);
  const textValue = csv.data.toString('utf8');
  assert.ok(textValue.startsWith('﻿"School Name"'));
  assert.ok(textValue.includes(`"'=HYPERLINK(""x"")"`), 'formula cells are made safe');
});

test('series, classes, subjects: assign, and refuse to remove what has books', async () => {
  const series = await admin.post('/api/admin/series', { name: 'Bright Start' });
  assert.equal(series.status, 201);
  assert.equal((await admin.post('/api/admin/series', { name: 'bright start' })).status, 409);
  const seriesId = series.data.id;

  assert.equal((await admin.put(`/api/admin/series/${seriesId}/classes`, { classIds: ['class-1', 'class-2'] })).status, 200);
  assert.equal((await admin.put(`/api/admin/series/${seriesId}/classes/class-3/subjects`, { subjectIds: ['maths'] })).status, 400, 'class not in the series');
  assert.equal((await admin.put(`/api/admin/series/${seriesId}/classes/class-1/subjects`, { subjectIds: ['maths', 'science', 'urdu'] })).status, 200);

  const structure = (await admin.get('/api/admin/structure')).data;
  assert.equal(structure.classes.length, 11);
  assert.deepEqual(structure.seriesClassSubjects.filter(row => row.seriesId === seriesId).map(row => row.subjectId).sort(), ['maths', 'science', 'urdu']);

  const subject = await admin.post('/api/admin/subjects', { name: 'Arabic', rtl: true });
  assert.equal(subject.status, 201);

  // a book in class-1 maths: maths and class-1 can no longer be removed
  const book = await admin.post('/api/admin/books', { title: 'Maths 1', seriesId, classId: 'class-1', subjectId: 'maths' });
  assert.equal(book.status, 201);
  const removeSubject = await admin.put(`/api/admin/series/${seriesId}/classes/class-1/subjects`, { subjectIds: ['science'] });
  assert.equal(removeSubject.status, 409);
  assert.equal(removeSubject.data.error.code, 'HAS_BOOKS');
  assert.equal((await admin.put(`/api/admin/series/${seriesId}/classes`, { classIds: ['class-2'] })).status, 409);
  assert.equal((await admin.put(`/api/admin/series/${seriesId}/classes/class-1/subjects`, { subjectIds: ['maths'] })).status, 200, 'subjects without books can go');
});

test('uploaded book: pages inserted, removed, overlays, publish, delete', async () => {
  const series = (await admin.post('/api/admin/series', { name: 'Pages Series' })).data.id;
  await admin.put(`/api/admin/series/${series}/classes`, { classIds: ['class-4'] });
  await admin.put(`/api/admin/series/${series}/classes/class-4/subjects`, { subjectIds: ['urdu'] });

  const missing = await admin.post('/api/admin/books', { title: '', seriesId: series, classId: 'class-4', subjectId: 'english' });
  assert.equal(missing.status, 400);
  assert.ok(missing.data.error.fields.title && missing.data.error.fields.subjectId);

  const { data: { id } } = await admin.post('/api/admin/books', { title: 'Urdu 4', seriesId: series, classId: 'class-4', subjectId: 'urdu' });
  const book = () => admin.get(`/api/admin/books/${id}`).then(result => result.data);
  assert.equal((await book()).rtl, true, 'Urdu books read right to left');
  assert.equal((await admin.post(`/api/admin/books/${id}/publish`, {})).status, 400, 'no pages yet');

  const upload = (image, position) => admin.request('POST', `/api/admin/books/${id}/pages${position ? `?position=${position}` : ''}`, { body: image, headers: { 'Content-Type': 'application/octet-stream' } });
  assert.equal((await upload(png(10, 20, [255, 0, 0]))).status, 201);
  assert.equal((await upload(png(10, 20, [0, 0, 255]))).status, 201);
  assert.equal((await upload(png(10, 20, [0, 255, 0]), 1)).status, 201, 'insert at the start');
  assert.equal((await upload(png(10, 20, [9, 9, 9]), 3)).status, 201, 'insert before the last page');
  assert.equal((await upload(Buffer.from('not an image'))).status, 400);
  assert.equal((await upload(png(), 9)).status, 400, 'position past the end');

  let pages = (await book()).pages;
  assert.equal(pages.length, 4);
  const colourOf = async index => (await admin.get(new URL(pages[index].url, t.baseUrl).pathname)).data;
  assert.deepEqual(await colourOf(0), png(10, 20, [0, 255, 0]));
  assert.deepEqual(await colourOf(2), png(10, 20, [9, 9, 9]));
  assert.deepEqual(await colourOf(3), png(10, 20, [0, 0, 255]));

  assert.equal((await admin.delete(`/api/admin/books/${id}/pages/${pages[0].id}`)).status, 200);
  pages = (await book()).pages;
  assert.equal(pages.length, 3);
  assert.deepEqual(pages.map(page => page.position), [1, 2, 3]);
  assert.deepEqual(await colourOf(0), png(10, 20, [255, 0, 0]));

  const overlays = [
    { id: 'button-1', type: 'video-button', x: 10, y: 10, label: 'Watch', bg: '#ff0000', fg: '#ffffff', title: 'Songs', videos: [{ title: 'Song 1', url: 'https://youtu.be/dQw4w9WgXcQ' }] },
    { id: 'qr-0001', type: 'qr', x: 50, y: 50, w: 20, h: 20, title: 'QR', videos: [{ title: 'Lesson', url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ' }] },
    { id: 'activity-1', type: 'activity', x: 10, y: 60, w: 50, h: 30, kind: 'tracing', title: 'Trace', button: { x: 20, y: 90 } }
  ];
  const saved = await admin.put(`/api/admin/books/${id}/pages/${pages[0].id}`, { overlays });
  assert.equal(saved.status, 200, JSON.stringify(saved.data));
  assert.equal(saved.data.overlays.length, 3);
  const bad = await admin.put(`/api/admin/books/${id}/pages/${pages[0].id}`, { overlays: [{ type: 'video-button', x: 2, y: 0, videos: [{ title: 'x', url: 'javascript:alert(1)' }] }] });
  assert.equal(bad.status, 400);

  assert.equal((await admin.request('PUT', `/api/admin/books/${id}/cover`, { body: png(30, 40), headers: { 'Content-Type': 'image/png' } })).status, 200);
  assert.equal((await admin.post(`/api/admin/books/${id}/publish`, {})).status, 200);
  assert.equal((await book()).status, 'published');

  const { rows: [{ count: before }] } = await t.pool.query('SELECT count(*) FROM assets');
  assert.equal((await admin.delete(`/api/admin/books/${id}`)).status, 200);
  const { rows: [{ count: afterDelete }] } = await t.pool.query('SELECT count(*) FROM assets');
  assert.equal(before - afterDelete, 4, 'the 3 pages and the cover are removed with the book');
  assert.equal((await admin.get(`/api/admin/books/${id}`)).status, 404);
});

test('bundled books keep their pages', async () => {
  const id = 'maxford-global-qaida-3-urdu';
  const bundled = (await admin.get(`/api/admin/books/${id}`)).data;
  assert.equal(bundled.source, 'bundled');
  assert.equal((await admin.request('POST', `/api/admin/books/${id}/pages`, { body: png(), headers: { 'Content-Type': 'image/png' } })).status, 400);
  assert.equal((await admin.delete(`/api/admin/books/${id}/pages/${bundled.pages[0].id}`)).status, 400);
  assert.equal((await admin.delete(`/api/admin/books/${id}`)).status, 400);
});

test('dashboard stats are real counts', async () => {
  const stats = (await admin.get('/api/admin/stats')).data;
  const { rows: [{ count: accounts }] } = await t.pool.query("SELECT count(*) FROM users WHERE role = 'user'");
  const { rows: [{ count: books }] } = await t.pool.query('SELECT count(*) FROM books');
  assert.equal(stats.accounts, accounts);
  assert.equal(stats.books, books);
});
