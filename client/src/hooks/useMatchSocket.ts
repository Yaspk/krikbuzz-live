import { useEffect, useState } from 'react';
import type { Ball } from '../../../server/src/modules/live-feed/scoreboard.service';

const MAX_BALLS = 600;

export function useMatchSocket(matchId: string) {
  const [balls, setBalls] = useState<Ball[]>([]);
  const [connected, setConnected] = useState(false);

  useEffect(() => {
    let socket: WebSocket;
    let timer: number | undefined;
    let lastSeq = 0;
    let attempts = 0;
    let stopped = false;

    function connect() {
      const protocol = location.protocol === 'https:' ? 'wss' : 'ws';
      socket = new WebSocket(`${protocol}://${location.host}/ws?matchId=${matchId}&since=${lastSeq}`);

      socket.onopen = () => {
        attempts = 0;
        setConnected(true);
      };
      socket.onmessage = (event) => {
        const message = JSON.parse(event.data);
        if (message.type !== 'ball' || message.seq <= lastSeq) return;
        lastSeq = message.seq;
        setBalls((old) => [...old, message].slice(-MAX_BALLS));
      };
      socket.onclose = () => {
        if (stopped) return;
        setConnected(false);
        // Wait longer each time, plus a random part so fans do not all return at once.
        const delay = Math.min(1000 * 2 ** attempts++, 10_000) + Math.random() * 1000;
        timer = window.setTimeout(connect, delay);
      };
    }

    connect();
    return () => {
      stopped = true;
      clearTimeout(timer);
      socket.close();
    };
  }, [matchId]);

  return { balls, connected };
}
