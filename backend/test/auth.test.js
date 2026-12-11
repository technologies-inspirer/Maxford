import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { PASSWORD, startTestServer } from './helpers.js';

let t;
before(async () => { t = await startTestServer('auth'); });
after(async () => { await t?.close(); });

test('sign in, session, sign out', async () => {
  await t.createUser({ email: 'school1@test.pk' });
  const browser = t.client();
  const login = await browser.login('School1@Test.pk');
  assert.equal(login.status, 200);
  assert.equal(login.data.user.email, 'school1@test.pk');
  assert.ok(login.data.csrfToken);
  assert.match(browser.cookie, /^mg_session=/);

  const session = await browser.get('/api/auth/session');
  assert.equal(session.data.user.email, 'school1@test.pk');

  const { rows: [stored] } = await t.pool.query('SELECT token_hash FROM sessions LIMIT 1');
  assert.notEqual(Buffer.from(stored.token_hash).toString('base64url'), browser.cookie.split('=')[1], 'only a hash of the token is stored');

  assert.equal((await browser.post('/api/auth/logout', {})).status, 200);
  assert.equal((await browser.get('/api/auth/session')).data.user, null);
  assert.equal((await browser.get('/api/catalog')).status, 401);
});

test('the session cookie is HttpOnly and SameSite', async () => {
  await t.createUser({ email: 'cookie@test.pk' });
  const response = await fetch(`${t.baseUrl}/api/auth/login`, {
    method: 'POST', headers: { 'Content-Type': 'application/json', Origin: 'http://127.0.0.1:5175' },
    body: JSON.stringify({ email: 'cookie@test.pk', password: PASSWORD })
  });
  const cookie = response.headers.getSetCookie()[0];
  assert.match(cookie, /HttpOnly/i);
  assert.match(cookie, /SameSite=Lax/i);
});

test('wrong password and unknown email give the same answer', async () => {
  await t.createUser({ email: 'wrong@test.pk' });
  const a = await t.client().login('wrong@test.pk', 'not-the-password');
  const b = await t.client().login('nobody@test.pk', 'not-the-password');
  assert.equal(a.status, 401);
  assert.equal(b.status, 401);
  assert.equal(a.data.error.message, b.data.error.message);
});

test('missing fields are marked', async () => {
  const result = await t.client().post('/api/auth/login', { email: '', password: '' });
  assert.equal(result.status, 400);
  assert.ok(result.data.error.fields.email);
  assert.ok(result.data.error.fields.password);
});

test('too many failed sign-ins are rate limited, even with the right password', async () => {
  await t.createUser({ email: 'limited@test.pk' });
  for (let i = 0; i < 5; i++) assert.equal((await t.client().login('limited@test.pk', 'bad-password')).status, 401);
  const blocked = await t.client().login('limited@test.pk');
  assert.equal(blocked.status, 429);
  assert.equal(blocked.data.error.code, 'RATE_LIMITED');
});

test('disabled and expired accounts cannot sign in', async () => {
  await t.createUser({ email: 'disabled@test.pk', enabled: false });
  await t.createUser({ email: 'expired@test.pk', expiresAt: new Date(Date.now() - 60000) });
  assert.equal((await t.client().login('disabled@test.pk')).data.error.code, 'ACCOUNT_DISABLED');
  assert.equal((await t.client().login('expired@test.pk')).data.error.code, 'ACCOUNT_EXPIRED');
});

test('an account that is disabled or expires while signed in loses access at once', async () => {
  const id = await t.createUser({ email: 'later@test.pk', allContent: true });
  const browser = t.client();
  await browser.login('later@test.pk');
  assert.equal((await browser.get('/api/catalog')).status, 200);
  await t.pool.query('UPDATE users SET expires_at = now() - interval \'1 second\' WHERE id = $1', [id]);
  const result = await browser.get('/api/catalog');
  assert.equal(result.status, 403);
  assert.equal(result.data.error.code, 'ACCOUNT_EXPIRED');
  const { rows: [{ count }] } = await t.pool.query('SELECT count(*) FROM sessions WHERE user_id = $1 AND revoked_at IS NULL', [id]);
  assert.equal(count, 0);
});

test('device limit: the next sign-in is refused, and concurrent sign-ins cannot pass the limit', async () => {
  const id = await t.createUser({ email: 'devices@test.pk', deviceLimit: 2 });
  const first = await t.client().login('devices@test.pk');
  assert.equal(first.status, 200);

  // five browsers at the same moment for the one free place
  const results = await Promise.all(Array.from({ length: 5 }, () => t.client().login('devices@test.pk')));
  assert.equal(results.filter(result => result.status === 200).length, 1);
  assert.ok(results.filter(result => result.status !== 200).every(result => result.status === 409 && result.data.error.code === 'DEVICE_LIMIT'));
  const { rows: [{ count }] } = await t.pool.query('SELECT count(*) FROM sessions WHERE user_id = $1 AND revoked_at IS NULL', [id]);
  assert.equal(count, 2);
});

test('signing out frees a device place', async () => {
  await t.createUser({ email: 'one@test.pk', deviceLimit: 1 });
  const a = t.client();
  await a.login('one@test.pk');
  assert.equal((await t.client().login('one@test.pk')).status, 409);
  await a.post('/api/auth/logout', {});
  assert.equal((await t.client().login('one@test.pk')).status, 200);
});

test('CSRF token and origin are required for changes', async () => {
  await t.createUser({ email: 'csrf@test.pk' });
  const browser = t.client();
  await browser.login('csrf@test.pk');

  const noToken = await browser.request('PUT', '/api/me/name', { json: { name: 'X' }, csrf: false });
  assert.equal(noToken.status, 403);
  assert.equal(noToken.data.error.code, 'CSRF');

  const otherSite = await browser.request('PUT', '/api/me/name', { json: { name: 'X' }, origin: 'https://evil.example' });
  assert.equal(otherSite.status, 403);
  assert.equal(otherSite.data.error.code, 'ORIGIN');

  const noOrigin = await browser.request('PUT', '/api/me/name', { json: { name: 'X' }, origin: null });
  assert.equal(noOrigin.status, 403);

  const ok = await browser.put('/api/me/name', { name: 'New Name' });
  assert.equal(ok.status, 200);
});

test('changing the password checks the current one and signs out other devices', async () => {
  await t.createUser({ email: 'pw@test.pk' });
  const a = t.client(), b = t.client();
  await a.login('pw@test.pk');
  await b.login('pw@test.pk');
  const wrong = await a.post('/api/auth/password', { currentPassword: 'nope-nope', newPassword: 'another-pass-1' });
  assert.equal(wrong.status, 400);
  assert.ok(wrong.data.error.fields.currentPassword);
  assert.equal((await a.post('/api/auth/password', { currentPassword: PASSWORD, newPassword: 'another-pass-1' })).status, 200);
  assert.ok((await a.get('/api/auth/session')).data.user, 'this device stays signed in');
  assert.equal((await b.get('/api/auth/session')).data.user, null, 'the other device is signed out');
  assert.equal((await t.client().login('pw@test.pk', 'another-pass-1')).status, 200);
});

test('a school account cannot use admin endpoints', async () => {
  await t.createUser({ email: 'notadmin@test.pk' });
  const browser = t.client();
  await browser.login('notadmin@test.pk');
  assert.equal((await browser.get('/api/admin/accounts')).status, 403);
  assert.equal((await t.client().get('/api/admin/accounts')).status, 401);
});
