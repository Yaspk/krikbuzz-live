import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { afterEach, expect, it } from 'vitest';
import { WebSocket } from 'ws';
import type { Db } from '../src/db/pool.js';
import { createRunner } from '../src/modules/live/runner.js';
import { insertBall } from '../src/modules/live/ball.repo.js';
import type { Ball } from '../../shared/scorecard.js';
import { attachWebSocket, createHub } from '../src/modules/live/hub.js';
import { testApp } from './helpers.js';

const cleanups: (() => void)[] = [];
afterEach(() => cleanups.splice(0).forEach((fn) => fn()));

async function setup(slowReplayMs = 0) {
  const { db } = await testApp();
  // Optionally slow down the replay query, to create a race on purpose.
  const slowDb = {
    query: async (...args: [string, unknown[]]) => {
      const result = await db.query(...args);
      await new Promise((r) => setTimeout(r, slowReplayMs));
      return result;
    },
  } as unknown as Db;

  const hub = createHub(slowDb);
  const runner = createRunner(db, hub.publish);
  const server = createServer();
  const wss = attachWebSocket(server, hub);
  await new Promise<void>((r) => server.listen(0, r));
  const url = `ws://localhost:${(server.address() as AddressInfo).port}/ws?matchId=demo`;
  cleanups.push(() => {
    wss.clients.forEach((s) => s.terminate());
    wss.close();
    server.close();
  });

  async function connect(query = '') {
    const socket = new WebSocket(url + query);
    const seqs: number[] = [];
    socket.on('message', (data) => seqs.push(JSON.parse(String(data)).seq));
    await new Promise((r) => socket.on('open', r));
    return { socket, seqs };
  }
  return { runner, connect, db };
}

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

it('delivers a ball to 50 clients within 1 second', async () => {
  const { runner, connect } = await setup();
  const clients = await Promise.all(Array.from({ length: 50 }, () => connect()));
  await runner.step();
  await wait(1000);
  expect(clients.every((c) => c.seqs.join() === '1')).toBe(true);
});

it('replays only the missed balls, in order', async () => {
  const { runner, connect } = await setup();
  for (let i = 0; i < 5; i++) await runner.step();
  const client = await connect('&since=2');
  await wait(100);
  await runner.step();
  await wait(100);
  expect(client.seqs).toEqual([3, 4, 5, 6]);
});

it('keeps order when balls arrive during the replay', async () => {
  const { runner, connect } = await setup(200);
  await runner.step();
  await runner.step();
  const client = await connect('&since=0');
  await runner.step(); // bowled while the replay query is still waiting
  await runner.step();
  await wait(500);
  expect(client.seqs).toEqual([1, 2, 3, 4]);
});


it('replays more than one page without gaps or duplicates', async () => {
  const { connect, db } = await setup();
  const total = 1_101;
  for (let seq = 1; seq <= total; seq++) {
    const ball: Ball = {
      seq, innings: 1, over: Math.floor((seq - 1) / 6) + 1, ball: ((seq - 1) % 6) + 1,
      striker: 'A Batter', bowler: 'B Bowler', runsBat: 0, extras: 0,
      extraType: null, wicket: false, commentary: null,
    };
    await insertBall(db, 'demo', 1, ball);
  }

  const client = await connect('&since=0');
  const deadline = Date.now() + 5_000;
  while (client.seqs.length < total && Date.now() < deadline) await wait(25);
  expect(client.seqs).toHaveLength(total);
  expect(client.seqs[0]).toBe(1);
  expect(client.seqs.at(-1)).toBe(total);
  expect(client.seqs.every((seq, index) => seq === index + 1)).toBe(true);
});

it('retains balls from older simulator loops for long-disconnect replay', async () => {
  const { runner, db } = await setup();
  const oldBall: Ball = {
    seq: 1, innings: 1, over: 1, ball: 1, striker: 'Old Batter', bowler: 'Old Bowler',
    runsBat: 1, extras: 0, extraType: null, wicket: false, commentary: null,
  };
  await insertBall(db, 'demo', 1, oldBall);

  // Seed a completed second loop. The next simulator delivery starts loop 3,
  // which previously triggered deletion of loop 1.
  let seq = 2;
  for (const innings of [1, 2]) {
    for (let wicket = 0; wicket < 10; wicket++) {
      await insertBall(db, 'demo', 2, {
        ...oldBall, seq: seq++, innings, over: 1, ball: wicket + 1,
        runsBat: 0, wicket: true,
      });
    }
  }

  await runner.step();
  const { rows } = await db.query('SELECT seq FROM balls WHERE match_id = $1 AND seq = $2', ['demo', 1]);
  expect(rows).toHaveLength(1);
});
