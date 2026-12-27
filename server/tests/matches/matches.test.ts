import request from 'supertest';
import { expect, it } from 'vitest';
import { signToken } from '../../src/modules/auth/auth.service.js';
import { createRunner } from '../../src/modules/live-feed/simulator/runner.js';
import { SECRET, testApp } from '../helpers.js';

it('returns only the balls after since, in order', async () => {
  const { app, runner } = await testApp();
  for (let i = 0; i < 5; i++) await runner.step();
  const res = await request(app).get('/api/matches/demo/balls?since=2');
  expect(res.body.balls.map((b: { seq: number }) => b.seq)).toEqual([3, 4, 5]);
  expect(res.body.balls[0].type).toBe('ball');
});

it('gives different seq numbers to balls requested together', async () => {
  const { runner } = await testApp();
  const balls = await Promise.all([runner.step(), runner.step(), runner.step()]);
  expect(balls.map((b) => b.seq)).toEqual([1, 2, 3]);
});

it('continues the sequence after a restart', async () => {
  const { db, runner } = await testApp();
  await runner.step();
  await runner.step();
  expect((await createRunner(db).step()).seq).toBe(3);
});

it('lists the demo match with its score', async () => {
  const { app } = await testApp();
  const res = await request(app).get('/api/matches');
  expect(res.body.matches[0]).toMatchObject({ id: 'demo', score: { runs: 0, overs: '0.0' } });
});

it('lets only an admin simulate', async () => {
  const { app } = await testApp();
  const simulate = (role: 'fan' | 'admin') =>
    request(app)
      .post('/api/matches/demo/simulate')
      .set('Authorization', `Bearer ${signToken({ id: 1, role }, SECRET)}`);
  expect((await simulate('fan')).status).toBe(403);
  expect((await simulate('admin')).body.ball.seq).toBe(1);
});
