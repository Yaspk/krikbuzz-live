import request from 'supertest';
import { expect, it } from 'vitest';
import { signToken } from '../../src/modules/auth/auth.service.js';
import { insertBall } from '../../src/modules/live-feed/delivery.service.js';
import type { Db } from '../../src/db/pool.js';
import { openOver, pointsFor } from '../../src/modules/predictions/scoring.service.js';
import type { Ball } from '../../src/modules/live-feed/scoreboard.service.js';
import { SECRET, testApp } from '../helpers.js';

const URL = '/api/matches/demo/predictions';

const ball = (seq: number, over: number, runsBat = 0, wicket = false): Ball => ({
  seq, innings: 1, over, ball: ((seq - 1) % 6) + 1, striker: 'A', bowler: 'B',
  runsBat, extras: 0, extraType: null, wicket, commentary: null,
});

async function bowl(db: Db, balls: Ball[]) {
  for (const b of balls) await insertBall(db, 'demo', 1, b);
}

async function addFan(db: Db, name: string, role: 'fan' | 'admin' = 'fan') {
  const { rows } = await db.query(
    `INSERT INTO users (email, name, password_hash, role) VALUES ($1, $2, 'x', $3) RETURNING id`,
    [`${name}@example.com`, name, role],
  );
  return `Bearer ${signToken({ id: rows[0].id, role }, SECRET)}`;
}

it('opens over 4 when 2.5 overs have been bowled', () => {
  const balls = Array.from({ length: 17 }, (_, i) => ball(i + 1, Math.floor(i / 6) + 1));
  expect(openOver(balls, 1)).toEqual({ loopNo: 1, innings: 1, over: 4 });
});

it('moves to the next innings after the 20th over starts', () => {
  expect(openOver([ball(1, 20)], 1)).toEqual({ loopNo: 1, innings: 2, over: 1 });
});

it('gives 10 for the right bucket, 3 next to it, 0 otherwise', () => {
  expect([0, 1, 2, 3].map((picked) => pointsFor(picked, 7))).toEqual([3, 10, 3, 0]);
});

it('scores three fans after the over and ranks them', async () => {
  const { app, db } = await testApp();
  const fans = [await addFan(db, 'Asha'), await addFan(db, 'Ben'), await addFan(db, 'Chitra')];
  await bowl(db, [ball(1, 1)]);
  for (const [i, bucket] of [3, 1, 0].entries()) {
    const res = await request(app).post(URL).set('Authorization', fans[i]).send({ innings: 1, over: 2, bucket });
    expect(res.status).toBe(201);
  }

  // Over 2 goes for 7 runs. Nothing is scored until its sixth ball.
  await bowl(db, [4, 1, 1, 1, 0].map((runs, i) => ball(i + 2, 2, runs)));
  let res = await request(app).get(URL).set('Authorization', fans[0]);
  expect(res.body.leaderboard).toEqual([]);

  await bowl(db, [ball(7, 2)]);
  res = await request(app).get(URL).set('Authorization', fans[0]);
  expect(res.body.leaderboard.map((r: { name: string; points: number }) => [r.name, r.points])).toEqual([
    ['Ben', 10], ['Chitra', 3], ['Asha', 0],
  ]);
  expect(res.body.mine[0]).toMatchObject({ over: 2, runs: 7, points: 0 });
});

it('locks a started over, allows one pick, and lets only fans predict', async () => {
  const { app, db } = await testApp();
  const fan = await addFan(db, 'Asha');
  const admin = await addFan(db, 'Boss', 'admin');
  await bowl(db, [ball(1, 1)]);
  const predict = (token: string, over: number) =>
    request(app).post(URL).set('Authorization', token).send({ innings: 1, over, bucket: 1 });

  expect((await predict(fan, 1)).status).toBe(409); // already started
  expect((await predict(fan, 3)).status).toBe(409); // too early
  expect((await predict(fan, 2)).status).toBe(201);
  expect((await predict(fan, 2)).status).toBe(409); // second pick
  expect((await predict(admin, 2)).status).toBe(403);
  expect((await request(app).post(URL).send({})).status).toBe(401);
});

it('gives no points for an over that was never bowled', async () => {
  const { app, db } = await testApp();
  const fan = await addFan(db, 'Asha');
  await bowl(db, [ball(1, 1)]);
  await request(app).post(URL).set('Authorization', fan).send({ innings: 1, over: 2, bucket: 0 });
  // All ten wickets fall inside over 1... so over 2 never happens.
  await bowl(db, Array.from({ length: 10 }, (_, i) => ball(i + 2, 1, 0, true)));
  const res = await request(app).get(URL).set('Authorization', fan);
  expect(res.body.mine[0]).toMatchObject({ over: 2, runs: null, points: 0 });
});
