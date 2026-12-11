// Runs PostgreSQL inside this project for local development (no system install): data in backend/.pgdata,
// port DEV_DB_PORT, user postgres with DEV_DB_PASSWORD. Keep this window open; Ctrl+C stops the database.
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import EmbeddedPostgres from 'embedded-postgres';
import { backendRoot } from '../src/config.js';

try { process.loadEnvFile(resolve(backendRoot, '.env')); } catch { /* .env is optional when the variables are set */ }
const port = Number(process.env.DEV_DB_PORT || 5433);
const password = process.env.DEV_DB_PASSWORD;
if (!password) { console.error('Set DEV_DB_PASSWORD in backend/.env (see .env.example).'); process.exit(1); }
const databaseDir = resolve(backendRoot, process.argv[2] || '.pgdata');

const server = new EmbeddedPostgres({ databaseDir, user: 'postgres', password, port, persistent: true, onLog: () => {},
  initdbFlags: ['--encoding=UTF8', '--locale=C'] });
if (!existsSync(resolve(databaseDir, 'PG_VERSION'))) {
  console.log('Creating the local database cluster in', databaseDir);
  await server.initialise();
}
await server.start();
const client = server.getPgClient();
await client.connect();
const { rowCount } = await client.query("SELECT 1 FROM pg_database WHERE datname = 'maxford'");
if (!rowCount) { await client.query("CREATE DATABASE maxford ENCODING 'UTF8' LC_COLLATE 'C' LC_CTYPE 'C' TEMPLATE template0"); console.log('Created database "maxford".'); }
await client.end();
console.log(`PostgreSQL is running on 127.0.0.1:${port} (database "maxford"). Press Ctrl+C to stop.`);

const stop = async () => { await server.stop(); process.exit(0); };
process.on('SIGINT', stop);
process.on('SIGTERM', stop);
setInterval(() => {}, 1 << 30);
