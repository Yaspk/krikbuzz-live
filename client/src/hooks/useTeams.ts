import { useCallback, useEffect, useState } from 'react';
import { api } from '../services/api';

type Match = { id: string; teamA: string; teamB: string };

export function useTeams(matchId: string) {
  const [teams, setTeams] = useState<[string, string] | null>(null);
  const [error, setError] = useState('');

  const load = useCallback(() => {
    setError('');
    api<{ matches: Match[] }>('/api/matches')
      .then(({ matches }) => {
        const match = matches.find((m) => m.id === matchId);
        if (match) setTeams([match.teamA, match.teamB]);
        else setError('Match not found');
      })
      .catch(() => setError('Could not load the match'));
  }, [matchId]);

  useEffect(load, [load]);

  return { teams, error, retry: load };
}
