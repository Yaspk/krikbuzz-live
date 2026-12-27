import { useState } from 'react';
import { api, tokenStore } from '../../lib/api';

export type Exchange = { question: string; answer: string };

export function useAsk() {
  const [history, setHistory] = useState<Exchange[]>([]);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function ask(question: string) {
    setBusy(true);
    setError('');
    try {
      const { answer } = await api<{ answer: string }>(
        '/api/matches/demo/ask', { question }, tokenStore.get() ?? undefined,
      );
      setHistory((old) => [...old, { question, answer }].slice(-10));
      return answer;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not ask');
      return null;
    } finally {
      setBusy(false);
    }
  }

  return { history, error, busy, ask };
}
