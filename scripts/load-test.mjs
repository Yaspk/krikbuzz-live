// Usage: node scripts/load-test.mjs wss://your-app.onrender.com
import WebSocket from 'ws';

const base = process.argv[2] ?? 'ws://localhost:3000';
const CLIENTS = 50;
const arrivals = new Map(); // seq -> time each client received it

const sockets = Array.from({ length: CLIENTS }, () => {
  const socket = new WebSocket(`${base}/ws?matchId=demo`);
  socket.on('error', (err) => console.error(err.message));
  socket.on('message', (data) => {
    const message = JSON.parse(data);
    if (message.type !== 'ball') return;
    arrivals.set(message.seq, [...(arrivals.get(message.seq) ?? []), Date.now()]);
  });
  return socket;
});

setTimeout(() => {
  // Ignore the first and last balls: some clients may still be joining or leaving.
  const balls = [...arrivals.keys()].sort((a, b) => a - b).slice(1, -1);
  const incomplete = balls.filter((seq) => arrivals.get(seq).length !== CLIENTS);
  const spread = balls.map((seq) => Math.max(...arrivals.get(seq)) - Math.min(...arrivals.get(seq)));
  console.log(`balls checked: ${balls.length}`);
  console.log(`balls missed by some client: ${incomplete.length}`);
  console.log(`worst gap between first and last client: ${Math.max(...spread)} ms`);
  sockets.forEach((s) => s.close());
}, 30_000);
