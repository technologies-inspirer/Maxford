import pg from 'pg';

// bigint counts (COUNT(*)) arrive as numbers; they stay far below 2^53 here
pg.types.setTypeParser(20, value => Number(value));

export function createPool(databaseUrl) {
  const pool = new pg.Pool({ connectionString: databaseUrl, max: 10, idleTimeoutMillis: 30000 });
  pool.on('error', error => console.error('PostgreSQL pool error:', error.message));
  return pool;
}

// Runs work(client) inside one transaction; rolls back on any error.
export async function transaction(pool, work) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await work(client);
    await client.query('COMMIT');
    return result;
  } catch (error) {
    await client.query('ROLLBACK').catch(() => {});
    throw error;
  } finally {
    client.release();
  }
}
