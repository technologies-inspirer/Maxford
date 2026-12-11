import { loadConfig } from '../src/config.js';
import { createPool } from '../src/db.js';
import { migrate } from '../src/migrations.js';

try { process.loadEnvFile(new URL('../.env', import.meta.url)); } catch { /* optional */ }
const pool = createPool(loadConfig().databaseUrl);
try {
  await migrate(pool);
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
} finally {
  await pool.end();
}
