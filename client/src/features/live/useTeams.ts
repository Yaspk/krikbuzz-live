import { useCallback, useEffect, useState } from 'react';
import { api } from '../../lib/api';
import { load as loadSaved, save } from '../offline/storage';

type Match = { id: string; teamA: string; teamB: string };

export function useTeams(matchId: string) {
  const [teams, setTeams] = useState(() => loadSaved<[string, string]>('teams'));
  const [error, setError] = useState('');

  const load = useCallback(() => {
    setError('');
    api<{ matches: Match[] }>('/api/matches')
      .then(({ matches }) => {
        const match = matches.find((m) => m.id === matchId);
        if (!match) return setError('Match not found');
        setTeams([match.teamA, match.teamB]);
        save('teams', [match.teamA, match.teamB]);
      })
      .catch(() => setError('Could not load the match'));
  }, [matchId]);

  useEffect(load, [load]);

  return { teams, error, retry: load };
}
