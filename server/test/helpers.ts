import { newDb } from 'pg-mem';
import { createApp } from '../src/app.js';
import { runSqlFile } from '../src/db/pool.js';

export const SECRET = 'test-secret-that-is-at-least-32-characters';

// A fresh in-memory database, so tests never touch the real one.
export async function testApp() {
  const { Pool } = newDb().adapters.createPg();
  const db = new Pool();
  await runSqlFile(db, 'schema.sql');
  return { app: createApp(db, SECRET), db };
}
