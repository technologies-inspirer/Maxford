import { loadConfig } from '../src/config.js';
import { createPool } from '../src/db.js';
import { seed } from '../src/seed.js';

try { process.loadEnvFile(new URL('../.env', import.meta.url)); } catch { /* optional */ }
const config = loadConfig();
const pool = createPool(config.databaseUrl);
try {
  await seed(pool, { booksDir: config.booksDir });
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
} finally {
  await pool.end();
}
