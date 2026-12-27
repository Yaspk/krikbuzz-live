import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { afterEach, expect, it } from 'vitest';
import { WebSocket } from 'ws';
import type { Db } from '../../src/db/pool.js';
import { createRunner } from '../../src/modules/live-feed/simulator/runner.js';
import { createHub } from '../../src/modules/live-feed/live.gateway.js';
import { attachWebSocket } from '../../src/websocket/websocket.server.js';
import { testApp } from '../helpers.js';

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
  return { runner, connect };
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
