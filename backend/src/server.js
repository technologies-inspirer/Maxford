import { createApp } from './app.js';
import { loadConfig } from './config.js';
import { createPool } from './db.js';

const config = loadConfig();
const pool = createPool(config.databaseUrl);
await pool.query('SELECT 1').catch(error => {
  console.error(`Cannot reach PostgreSQL (${error.message}). Start it with "npm run db:start" and run "npm run db:setup".`);
  process.exit(1);
});
const { rows: [{ exists }] } = await pool.query("SELECT to_regclass('public.users') IS NOT NULL AS exists");
if (!exists) {
  console.error('The database has no tables yet. Run "npm run db:setup" in backend/.');
  process.exit(1);
}
if (!config.bookKey) console.warn('BOOK_KEY is not set: bundled book pages are served only where the unlocked pNNN.jpg files exist.');

const server = createApp({ pool, config }).listen(config.port, error => {
  if (error) {
    console.error(error.code === 'EADDRINUSE' ? `Port ${config.port} is already in use: is the API already running? Stop it, or set PORT in backend/.env.` : `Could not start the API: ${error.message}`);
    process.exit(1);
  }
  console.log(`Maxford Global API on http://127.0.0.1:${config.port}/api`);
});
const stop = () => server.close(() => pool.end().then(() => process.exit(0)));
process.on('SIGINT', stop);
process.on('SIGTERM', stop);
