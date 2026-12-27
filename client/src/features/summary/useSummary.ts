import { useCallback, useState } from 'react';
import type { InningsSummary } from '../../../../shared/summary';
import { api } from '../../lib/api';

const order = (s: InningsSummary) => s.loopNo * 2 + s.innings;

// Holds the latest summary. The socket hook feeds it, so there is still one connection.
export function useSummary(matchId: string) {
  const [summary, setSummary] = useState<InningsSummary | null>(null);

  // A slow fetch must never replace a newer summary that arrived live.
  const receive = useCallback((next: InningsSummary) => {
    setSummary((old) => (old && order(old) > order(next) ? old : next));
  }, []);

  const load = useCallback(() => {
    api<{ summary: InningsSummary | null }>(`/api/matches/${matchId}/summary`)
      .then((data) => data.summary && receive(data.summary))
      .catch(() => {});
  }, [matchId, receive]);

  return { summary, receive, load };
}
