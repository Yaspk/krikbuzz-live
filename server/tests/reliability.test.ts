import request from 'supertest';
import { expect, it } from 'vitest';
import { signToken } from '../src/modules/auth/auth.service.js';
import { deleteOldBalls, insertBall, KEPT_BALLS, loopStartSeq } from '../src/modules/live/ball.repo.js';
import { SECRET, testApp } from './helpers.js';

const ball = {
  innings: 1, over: 1, ball: 1, striker: 'A', bowler: 'B',
  runsBat: 1, extras: 0, extraType: null, wicket: false, commentary: null,
};

it('asks a deleted user to log in again instead of failing', async () => {
  const { app, db } = await testApp();
  // pg-mem does not set error codes, so fail the way real Postgres does.
  const query = db.query.bind(db);
  db.query = ((sql: string, values?: unknown[]) =>
    sql.includes('INSERT INTO chat_messages')
      ? Promise.reject(Object.assign(new Error('foreign key'), { code: '23503' }))
      : query(sql, values)) as typeof db.query;
  const ghost = signToken({ id: 999, role: 'fan' }, SECRET);
  const res = await request(app).post('/api/matches/demo/chat')
    .set('Authorization', `Bearer ${ghost}`).send({ text: 'hello' });
  expect(res.status).toBe(401);
});

it('deletes only balls older than the retained window', async () => {
  const { db } = await testApp();
  for (const seq of [1, 2, KEPT_BALLS + 1]) await insertBall(db, 'demo', seq, { ...ball, seq });
  await deleteOldBalls(db, 'demo', KEPT_BALLS + 1);
  const { rows } = await db.query('SELECT seq FROM balls ORDER BY seq');
  expect(rows.map((r) => r.seq)).toEqual([2, KEPT_BALLS + 1]);
});

it('tells a new viewer where the current match run starts', async () => {
  const { db } = await testApp();
  await insertBall(db, 'demo', 1, { ...ball, seq: 1 });
  await insertBall(db, 'demo', 2, { ...ball, seq: 2 });
  expect(await loopStartSeq(db, 'demo', 2)).toBe(1);
});
