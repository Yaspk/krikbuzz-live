import { newDb } from 'pg-mem';
import { noLlm, type Llm } from '../src/modules/ai/llm.js';
import { createApp } from '../src/app.js';
import { runSqlFile } from '../src/db/pool.js';
import { createRunner } from '../src/modules/live/runner.js';

export const SECRET = 'test-secret-that-is-at-least-32-characters';

// A fresh in-memory database, so tests never touch the real one.
export async function testApp(llm: Llm = noLlm) {
  const { Pool } = newDb().adapters.createPg();
  const db = new Pool();
  await runSqlFile(db, 'schema.sql');
  const runner = createRunner(db);
  return { app: createApp(db, SECRET, runner, { llm, broadcast: () => {} }), db, runner };
}
