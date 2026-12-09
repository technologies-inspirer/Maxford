// Test helpers: a fresh database on the local PostgreSQL (npm run db:start), the app on a free port, and a small
// browser-like client that keeps its own session cookie and CSRF token.
import { deflateSync } from 'node:zlib';
import pg from 'pg';
import { loadConfig, backendRoot } from '../src/config.js';
import { createPool } from '../src/db.js';
import { migrate } from '../src/migrations.js';
import { seed } from '../src/seed.js';
import { createApp } from '../src/app.js';
import { hashPassword } from '../src/security/passwords.js';

try { process.loadEnvFile(`${backendRoot}/.env`); } catch { /* the variables may come from the environment */ }

export const ORIGIN = 'http://127.0.0.1:5175';
export const PASSWORD = 'correct-horse-9';

// Each test file gets its own database (maxford_test_<name>), made fresh, so files never see each other's data.
export async function startTestServer(name) {
  const base = process.env.TEST_DATABASE_URL || process.env.DATABASE_URL;
  if (!base) throw new Error('Set DATABASE_URL (backend/.env) and start the database with npm run db:start.');
  const database = `maxford_test_${name}`;
  const admin = new pg.Client({ connectionString: Object.assign(new URL(base), { pathname: '/postgres' }).toString() });
  await admin.connect();
  await admin.query(`DROP DATABASE IF EXISTS ${database} WITH (FORCE)`);
  await admin.query(`CREATE DATABASE ${database} ENCODING 'UTF8' LC_COLLATE 'C' LC_CTYPE 'C' TEMPLATE template0`);
  await admin.end();

  const url = Object.assign(new URL(base), { pathname: `/${database}` }).toString();
  const pool = createPool(url);
  await migrate(pool, () => {});
  const config = loadConfig({ databaseUrl: url, origins: [ORIGIN], bookKey: null, serveFrontend: false });
  await seed(pool, { booksDir: config.booksDir, log: () => {} });
  const app = createApp({ pool, config });
  const server = await new Promise(resolve => { const s = app.listen(0, '127.0.0.1', () => resolve(s)); });
  const baseUrl = `http://127.0.0.1:${server.address().port}`;

  return {
    pool, config, baseUrl,
    client: () => new Client(baseUrl),
    async createUser({ email, role = 'user', enabled = true, expiresAt = null, deviceLimit = null, allContent = false, password = PASSWORD }) {
      const { rows: [user] } = await pool.query(
        'INSERT INTO users (role, email, name, password_hash, enabled, expires_at, device_limit, all_content) VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING id',
        [role, email, email.split('@')[0], await hashPassword(password), enabled, expiresAt, deviceLimit, allContent]);
      if (role === 'user') {
        await pool.query("INSERT INTO school_profiles (user_id, school_name, address, country, province, city) VALUES ($1, $2, 'Street 1', 'Pakistan', 'Punjab', 'Lahore')", [user.id, email]);
      }
      return user.id;
    },
    async close() {
      await new Promise(resolve => server.close(resolve));
      await pool.end();
    }
  };
}

export class Client {
  constructor(baseUrl) { this.baseUrl = baseUrl; this.cookie = ''; this.csrf = ''; }

  async request(method, path, { json, body, headers = {}, origin = ORIGIN, csrf = true } = {}) {
    const all = { ...headers };
    if (origin) all.Origin = origin;
    if (this.cookie) all.Cookie = this.cookie;
    if (csrf && this.csrf) all['X-CSRF-Token'] = this.csrf;
    if (json !== undefined) { all['Content-Type'] = 'application/json'; body = JSON.stringify(json); }
    const response = await fetch(this.baseUrl + path, { method, headers: all, body, redirect: 'manual' });
    const set = response.headers.getSetCookie?.() || [];
    for (const line of set) {
      const [pair] = line.split(';');
      const [name, value] = pair.split('=');
      if (name === 'mg_session') this.cookie = value ? `mg_session=${value}` : '';
    }
    const type = response.headers.get('content-type') || '';
    const data = type.includes('application/json') ? await response.json() : Buffer.from(await response.arrayBuffer());
    return { status: response.status, data, headers: response.headers };
  }
  get(path, options) { return this.request('GET', path, options); }
  post(path, json, options) { return this.request('POST', path, { ...options, json }); }
  put(path, json, options) { return this.request('PUT', path, { ...options, json }); }
  delete(path, options) { return this.request('DELETE', path, options); }

  async login(email, password = PASSWORD) {
    const result = await this.post('/api/auth/login', { email, password });
    if (result.status === 200) this.csrf = result.data.csrfToken;
    return result;
  }
}

// A real PNG of the given size (solid colour), small enough for quick uploads.
export function png(width = 4, height = 6, rgb = [200, 40, 40]) {
  const crcTable = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
  const crc = buffer => { let c = 0xffffffff; for (const byte of buffer) c = crcTable[(c ^ byte) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
  const chunk = (type, data) => {
    const length = Buffer.alloc(4); length.writeUInt32BE(data.length);
    const body = Buffer.concat([Buffer.from(type, 'latin1'), data]);
    const sum = Buffer.alloc(4); sum.writeUInt32BE(crc(body));
    return Buffer.concat([length, body, sum]);
  };
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width, 0); header.writeUInt32BE(height, 4);
  header[8] = 8; header[9] = 2;
  const row = Buffer.concat([Buffer.from([0]), Buffer.from(Array.from({ length: width }, () => rgb).flat())]);
  const raw = Buffer.concat(Array.from({ length: height }, () => row));
  return Buffer.concat([Buffer.from('\x89PNG\r\n\x1a\n', 'latin1'), chunk('IHDR', header), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}

export const SCHOOL = {
  schoolName: 'Green Valley School', address: '12 Mall Road', country: 'Pakistan', province: 'Punjab', city: 'Lahore',
  phone: '+92 300 1234567', contactName: 'Ayesha Khan', contactEmail: 'principal@greenvalley.test', contactPhone: '0300-7654321'
};
