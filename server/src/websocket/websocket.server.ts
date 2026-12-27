import type { Server } from 'node:http';
import { WebSocket, WebSocketServer } from 'ws';
import type { Hub } from '../modules/live-feed/live.gateway.js';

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
