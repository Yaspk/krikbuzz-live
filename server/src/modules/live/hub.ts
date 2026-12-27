import type { Server } from 'node:http';
import { WebSocket, WebSocketServer } from 'ws';
import { ballsSince } from './ball.repo.js';
import type { Db } from '../../db/pool.js';
import type { Ball } from '../../../../shared/scorecard.js';
import { toMessage } from '../matches/match.routes.js';

type Client = {
  socket: WebSocket;
  lastSeq: number; // highest seq already sent to this client
  buffer: Ball[] | null; // holds live balls while the replay is running
};

const MAX_UNSENT_BYTES = 1_000_000;

export function createHub(db: Db) {
  const rooms = new Map<string, Set<Client>>();

  function send(client: Client, ball: Ball, data = JSON.stringify(toMessage(ball))) {
    if (ball.seq <= client.lastSeq || client.socket.readyState !== WebSocket.OPEN) return;
    client.lastSeq = ball.seq;
    client.socket.send(data);
  }

  function publish(matchId: string, ball: Ball) {
    const data = JSON.stringify(toMessage(ball)); // turn into text once for everyone
    for (const client of rooms.get(matchId) ?? []) {
      if (client.buffer) client.buffer.push(ball);
      // A very slow client is dropped. It reconnects and replays what it missed.
      else if (client.socket.bufferedAmount > MAX_UNSENT_BYTES) client.socket.terminate();
      else send(client, ball, data);
    }
  }

  // For updates that are not balls, such as a new leaderboard.
  function broadcast(matchId: string, message: object) {
    const data = JSON.stringify(message);
    for (const client of rooms.get(matchId) ?? []) {
      if (client.socket.readyState === WebSocket.OPEN) client.socket.send(data);
    }
  }

  // since is null for a new viewer who only wants live balls.
  async function join(socket: WebSocket, matchId: string, since: number | null) {
    const client: Client = { socket, lastSeq: since ?? 0, buffer: since === null ? null : [] };

    // 1. Join the room first, so no ball can slip past while we read the database.
    const room = rooms.get(matchId) ?? new Set<Client>();
    rooms.set(matchId, room.add(client));
    socket.on('close', () => room.delete(client));

    if (since === null) return;

    // 2. Send the missed balls from the database.
    for (const ball of await ballsSince(db, matchId, since)) send(client, ball);

    // 3. Send what arrived meanwhile (send skips repeats), then go live.
    for (const ball of client.buffer ?? []) send(client, ball);
    client.buffer = null;
  }

  return { publish, broadcast, join };
}

export type Hub = ReturnType<typeof createHub>;

export function attachWebSocket(server: Server, hub: Hub) {
  const wss = new WebSocketServer({ server, path: '/ws', maxPayload: 1024 });
  const alive = new WeakSet<WebSocket>();

  wss.on('connection', (socket, request) => {
    alive.add(socket);
    socket.on('pong', () => alive.add(socket));
    socket.on('error', (err) => console.error('socket error', err.message));

    const params = new URL(request.url ?? '/', 'http://localhost').searchParams;
    const matchId = params.get('matchId');
    const since = params.has('since') ? Number(params.get('since')) : null;

    const badSince = since !== null && !(Number.isInteger(since) && since >= 0 && since <= 2147483647);
    if (matchId !== 'demo' || badSince) {
      socket.close(1008, 'Unknown match or bad since');
      return;
    }

    hub.join(socket, matchId, since).catch((err) => {
      console.error('replay failed', err.message);
      socket.close(1011, 'Replay failed');
    });
  });

  // Close connections that stopped answering, for example a phone that lost signal.
  const heartbeat = setInterval(() => {
    for (const socket of wss.clients) {
      if (!alive.has(socket)) socket.terminate();
      else {
        alive.delete(socket);
        socket.ping();
      }
    }
  }, 30_000);
  wss.on('close', () => clearInterval(heartbeat));

  return wss;
}
