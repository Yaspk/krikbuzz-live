import { existsSync, readFileSync } from 'node:fs';
import pg from 'pg';

// The small part of pg that the app uses. Tests pass in an in-memory version.
export type Db = Pick<pg.Pool, 'query'>;

export function createPool(connectionString: string) {
  const isSupabase = new URL(connectionString).hostname.endsWith('.supabase.com');
  const caFile = 'certs/supabase-ca.crt';

  if (isSupabase && !existsSync(caFile)) {
    throw new Error(`Download the Supabase CA certificate to ${caFile}`);
  }

  const pool = new pg.Pool({
    connectionString,
    max: 10,
    // Encrypt the connection and check that we are really talking to Supabase.
    ssl: isSupabase ? { ca: readFileSync(caFile, 'utf8') } : undefined,
  });
  // Without this, the database closing an idle connection would crash the server.
  pool.on('error', (err) => console.error('database', err.message));
  return pool;
}

export async function runSqlFile(db: Db, file: string) {
  await db.query(readFileSync(`server/src/db/${file}`, 'utf8'));
}
