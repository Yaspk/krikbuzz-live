import { WebSocket } from 'ws';
import type { Db } from '../../db/pool.js';
import { ballsSince, toMessage } from './delivery.service.js';
import type { Ball } from './scoreboard.service.js';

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

  return { publish, join };
}

export type Hub = ReturnType<typeof createHub>;
