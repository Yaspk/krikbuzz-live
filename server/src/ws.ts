import type { Server } from 'node:http';
import { WebSocketServer } from 'ws';

export function attachWebSocket(server: Server) {
  const wss = new WebSocketServer({ server, path: '/ws' });

  wss.on('connection', (socket, request) => {
    const url = new URL(request.url ?? '/', 'http://localhost');
    const matchId = url.searchParams.get('matchId');

    socket.on('error', (err) => console.error('socket error', err.message));

    if (!matchId) {
      socket.close(1008, 'matchId is required');
      return;
    }

    socket.send(JSON.stringify({ type: 'hello', matchId }));
  });

  return wss;
}
