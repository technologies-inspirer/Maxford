import { readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { backendRoot } from './config.js';

const directory = resolve(backendRoot, 'migrations');

// Applies migrations/NNN_name.sql in order, each once and in its own transaction. Applied migrations are never
// changed or re-run; a schema change is a new file. An advisory lock keeps two servers from migrating at once.
export async function migrate(pool, log = console.log) {
  const client = await pool.connect();
  try {
    await client.query('SELECT pg_advisory_lock(714920)');
    await client.query('CREATE TABLE IF NOT EXISTS schema_migrations (version text PRIMARY KEY, applied_at timestamptz NOT NULL DEFAULT now())');
    const applied = new Set((await client.query('SELECT version FROM schema_migrations')).rows.map(row => row.version));
    const files = readdirSync(directory).filter(name => /^\d{3}_[a-z0-9_]+\.sql$/.test(name)).sort();
    let count = 0;
    for (const file of files) {
      const version = file.slice(0, -4);
      if (applied.has(version)) continue;
      await client.query('BEGIN');
      try {
        await client.query(readFileSync(resolve(directory, file), 'utf8'));
        await client.query('INSERT INTO schema_migrations (version) VALUES ($1)', [version]);
        await client.query('COMMIT');
      } catch (error) {
        await client.query('ROLLBACK');
        throw new Error(`Migration ${file} failed: ${error.message}`);
      }
      log(`Applied ${file}`);
      count++;
    }
    if (!count) log('Database schema is up to date.');
    return count;
  } finally {
    await client.query('SELECT pg_advisory_unlock(714920)').catch(() => {});
    client.release();
  }
}
