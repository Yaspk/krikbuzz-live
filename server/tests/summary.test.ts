import request from 'supertest';
import { expect, it } from 'vitest';
import { noLlm } from '../src/modules/ai/llm.js';
import { inningsHighlights, inningsResult } from '../src/modules/summary/highlights.js';
import { pickHighlights } from '../src/modules/summary/pick.js';
import { createSummariser } from '../src/modules/summary/summariser.js';
import { createRunner } from '../src/modules/live/runner.js';
import type { Delivery } from '../../shared/scorecard.js';
import { testApp } from './helpers.js';

const ball = (runsBat: number, extra: Partial<Delivery> = {}): Delivery => ({
  innings: 1, over: 1, ball: 1, striker: 'R Sharma', bowler: 'D Chahar',
  runsBat, extras: 0, extraType: null, wicket: false, ...extra,
});

it('writes highlights from the balls', () => {
  const lines = inningsHighlights([ball(4), ball(6), ball(0, { wicket: true })]);
  expect(lines[0]).toBe('R Sharma top scored with 10 off 3 balls (1 four, 1 six).');
  expect(lines[1]).toBe('D Chahar took 1 wicket for 10 runs in 0.3 overs.');
  expect(lines[2]).toBe('The best partnership was 10 runs, by R Sharma and I Kishan.');
});

it('states the result', () => {
  const balls = [ball(4), ball(1, { innings: 2 })];
  expect(inningsResult(balls, 1, ['A', 'B'])).toBe('B need 5 to win.');
  expect(inningsResult(balls, 2, ['A', 'B'])).toBe('A won by 3 runs.');
});

it('shows the three the model picks, and never its words', async () => {
  const lines = ['a', 'b', 'c', 'd', 'e'];
  expect(await pickHighlights(lines, async () => '5, 2, 4')).toEqual(['e', 'b', 'd']);
  expect(await pickHighlights(lines, async () => '4, 4, 99')).toEqual(['d', 'a', 'b']);
  expect(await pickHighlights(lines, async () => 'Sharma hit 999')).toEqual(['a', 'b', 'c']);
  expect(await pickHighlights(lines, noLlm)).toEqual(['a', 'b', 'c']);
});

it('saves and serves a summary when each innings ends', async () => {
  const { app, db } = await testApp();
  const summariser = createSummariser(db, noLlm, () => {});
  const ended: Promise<void>[] = [];
  const runner = createRunner(db, undefined, undefined, (id, loopNo, balls) => {
    ended.push(summariser.add(id, loopNo, balls));
  });
  expect((await request(app).get('/api/matches/demo/summary')).body.summary).toBeNull();

  while (!ended.length) await runner.step();
  await ended[0];
  const { body } = await request(app).get('/api/matches/demo/summary');
  expect(body.summary).toMatchObject({ innings: 1, loopNo: 1 });
  expect(body.summary.highlights).toHaveLength(3);
}, 30_000);
