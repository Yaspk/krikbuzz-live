import { useEffect, useState } from 'react';
import type { ChatMessage } from '../../../../shared/chat';
import type { Leader } from '../../../../shared/prediction';
import type { Ball } from '../../../../shared/scorecard';
import { api } from '../../lib/api';
import { useSummary } from '../summary/useSummary';

const MAX_BALLS = 600;

// Joins two lists of chat messages without repeats, in id order.
function mergeChat(old: ChatMessage[], incoming: ChatMessage[]) {
  const byId = new Map([...old, ...incoming].map((m) => [m.id, m]));
  return [...byId.values()].sort((a, b) => a.id - b.id).slice(-100);
}

export function useMatchSocket(matchId: string) {
  const [balls, setBalls] = useState<Ball[]>([]);
  const [connected, setConnected] = useState(false);
  // Commentary arrives just after its ball, so it is kept by seq and joined below.
  const [notes, setNotes] = useState<Record<number, string>>({});
  const [messages, setMessages] = useState<ChatMessage[] | null>(null);
  const [chatError, setChatError] = useState(false);
  const [leaders, setLeaders] = useState<Leader[] | null>(null);
  const { summary, receive: receiveSummary, load: loadSummary } = useSummary(matchId);

  useEffect(() => {
    let socket: WebSocket;
    let timer: number | undefined;
    let lastSeq = 0;
    let attempts = 0;
    let stopped = false;

    // A new viewer needs only the current match run, not the whole history.
    async function start() {
      try {
        const data = await api<{ matches: { id: string; score: { replayFrom: number } }[] }>('/api/matches');
        lastSeq = data.matches.find((m) => m.id === matchId)?.score.replayFrom ?? 0;
      } catch { /* offline: ask for everything, the socket keeps retrying */ }
      if (!stopped) connect();
    }

    function connect() {
      const protocol = location.protocol === 'https:' ? 'wss' : 'ws';
      socket = new WebSocket(`${protocol}://${location.host}/ws?matchId=${matchId}&since=${lastSeq}`);

      socket.onopen = () => {
        attempts = 0;
        setConnected(true);
        // Chat sent while we were offline comes from the history endpoint.
        api<{ messages: ChatMessage[] }>(`/api/matches/${matchId}/chat`)
          .then((data) => {
            setMessages((old) => mergeChat(old ?? [], data.messages));
            setChatError(false);
          })
          .catch(() => setChatError(true));
        // Fetch on every connect, in case an update was missed while offline.
        api<{ leaderboard: Leader[] }>(`/api/matches/${matchId}/leaderboard`)
          .then((data) => setLeaders(data.leaderboard))
          .catch(() => {});
        loadSummary();
      };
      socket.onmessage = (event) => {
        const message = JSON.parse(event.data);
        if (message.type === 'commentary') {
          setNotes((old) => ({ ...old, [message.seq]: message.commentary }));
        }
        if (message.type === 'chat') setMessages((old) => mergeChat(old ?? [], [message.message]));
        if (message.type === 'leaderboard') setLeaders(message.leaderboard);
        if (message.type === 'summary') receiveSummary(message.summary);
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

    void start();
    return () => {
      stopped = true;
      clearTimeout(timer);
      socket?.close();
    };
  }, [matchId, loadSummary, receiveSummary]);

  const withCommentary = balls.map((b) => (notes[b.seq] ? { ...b, commentary: notes[b.seq] } : b));

  return { balls: withCommentary, connected, leaders, summary, messages, chatError };
}
