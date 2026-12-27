import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { savePrediction } from '../src/modules/predictions/prediction.repo.js';
import { bucketFor, openOver, pointsFor } from '../../shared/prediction.js';
import { testApp } from './helpers.js';

async function setup() {
  const { app, db, runner } = await testApp();
  const res = await request(app)
    .post('/api/auth/signup')
    .send({ email: 'fan@example.com', password: 'password123', name: 'Asha' });
  const predict = (body: object) =>
    request(app)
      .post('/api/matches/demo/predictions')
      .set('Authorization', `Bearer ${res.body.token}`)
      .send(body);
  const board = async () => (await request(app).get('/api/matches/demo/leaderboard')).body.leaderboard;
  return { app, db, runner, predict, board, userId: res.body.user.id as number };
}

describe('rules', () => {
  it('puts runs in buckets and scores them', () => {
    expect([5, 6, 10, 11].map(bucketFor)).toEqual(['0-5', '6-10', '6-10', '11+']);
    expect(pointsFor('6-10', '6-10')).toBe(10);
    expect(pointsFor('6-10', '11+')).toBe(3);
    expect(pointsFor('0-5', '11+')).toBe(0);
  });

  it('opens over 1 before any ball', () => {
    expect(openOver([])).toMatchObject({ innings: 1, over: 1 });
  });
});

describe('API', () => {
  it('allows one prediction per fan per over', async () => {
    const { predict } = await setup();
    const body = { innings: 1, over: 1, bucket: '6-10' };
    expect((await predict(body)).status).toBe(201);
    expect((await predict(body)).status).toBe(409);
  });

  it('rejects a started over and opens the next one', async () => {
    const { runner, predict } = await setup();
    await runner.step();
    expect((await predict({ innings: 1, over: 1, bucket: '0-5' })).status).toBe(409);
    expect((await predict({ innings: 1, over: 2, bucket: '0-5' })).status).toBe(201);
  });

  it('refuses at database level once the over has a ball', async () => {
    const { db, runner, userId } = await setup();
    await runner.step();
    const outcome = await savePrediction(db, 'demo', { loopNo: 1, innings: 1, over: 1 }, userId, '0-5');
    expect(outcome).toBe('locked');
  });

  it('ranks several fans, giving 10 to the right bucket and 3 to a neighbour', async () => {
    const { app, runner, board } = await setup();
    for (const bucket of ['0-5', '6-10', '11+']) {
      const signup = await request(app)
        .post('/api/auth/signup')
        .send({ email: `${bucket.length}${bucket[0]}@x.com`, password: 'password123', name: bucket });
      await request(app)
        .post('/api/matches/demo/predictions')
        .set('Authorization', `Bearer ${signup.body.token}`)
        .send({ innings: 1, over: 1, bucket });
    }

    let runs = 0;
    for (let legal = 0; legal < 6; ) {
      const b = await runner.step();
      runs += b.runsBat + b.extras;
      if (!b.extraType) legal += 1;
    }

    const leaders = await board();
    const actual = bucketFor(runs);
    for (const leader of leaders) {
      // In this test each fan is named after the bucket they picked.
      expect(leader.points).toBe(pointsFor(leader.name, actual));
    }
    expect(leaders[0]).toMatchObject({ name: actual, points: 10, exact: 1 });
  });

  it('scores after the over and updates the leaderboard', async () => {
    const { runner, predict, board } = await setup();
    await predict({ innings: 1, over: 1, bucket: '6-10' });

    let runs = 0;
    let legal = 0;
    while (legal < 6) {
      expect((await board())[0].points).toBe(0); // not scored early
      const b = await runner.step();
      runs += b.runsBat + b.extras;
      if (!b.extraType) legal += 1;
    }
    expect((await board())[0].points).toBe(pointsFor('6-10', bucketFor(runs)));
  });
});
