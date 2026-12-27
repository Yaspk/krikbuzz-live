import { expect, it } from 'vitest';
import { summarise, type Delivery } from '../../src/modules/live-feed/scoreboard.service.js';
import { nextDelivery } from '../../src/modules/live-feed/simulator/engine.js';

const ball = (changes: Partial<Delivery> = {}): Delivery => ({
  innings: 1, over: 1, ball: 1, striker: 'A', bowler: 'B',
  runsBat: 0, extras: 0, extraType: null, wicket: false, ...changes,
});

it('counts wide and no-ball runs but not the balls', () => {
  const s = summarise([
    ball({ runsBat: 4 }),
    ball({ extras: 1, extraType: 'wide' }),
    ball({ runsBat: 6, extras: 1, extraType: 'noball' }),
  ]);
  expect(s).toMatchObject({ runs: 12, legalBalls: 1, overs: '0.1', runRate: 72 });
});

it('rotates the strike on odd runs and at the end of an over', () => {
  expect(summarise([ball({ runsBat: 1 })]).striker).toBe(1);
  expect(summarise(Array.from({ length: 6 }, () => ball())).striker).toBe(1);
});

it('plays two legal innings and then starts a new loop', () => {
  let seed = 1; // a fixed seed gives the same match every run
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const balls: Delivery[] = [];
  let next = nextDelivery(balls, random);
  while (!next.newLoop) {
    balls.push(next.delivery);
    next = nextDelivery(balls, random);
  }
  for (const innings of [1, 2]) {
    const s = summarise(balls.filter((b) => b.innings === innings));
    expect(s.legalBalls).toBeLessThanOrEqual(120);
    expect(s.wickets).toBeLessThanOrEqual(10);
    expect(s.legalBalls).toBeGreaterThan(0);
  }
  expect(next.delivery).toMatchObject({ innings: 1, over: 1, ball: 1 });
});
