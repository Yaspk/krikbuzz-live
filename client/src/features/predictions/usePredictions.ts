import { useEffect, useState } from 'react';
import type { Bucket } from '../../../../shared/prediction';
import { api, tokenStore } from '../../lib/api';

export type Pick = {
  innings: number;
  over: number;
  bucket: Bucket;
  points: number | null;
  actualRuns?: number | null;
};

const URL = '/api/matches/demo/predictions';

// The logged-in fan's picks. `version` changes whenever they should be reloaded.
export function usePredictions(loggedIn: boolean, version: unknown) {
  const [mine, setMine] = useState<Pick[]>([]);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const token = tokenStore.get();
    setError('');
    if (!loggedIn || !token) return setMine([]);
    api<{ predictions: Pick[] }>(URL, undefined, token)
      .then((data) => setMine(data.predictions))
      .catch(() => setError('Could not load your predictions'));
  }, [loggedIn, version]);

  async function predict(innings: number, over: number, bucket: Bucket) {
    setBusy(true);
    setError('');
    try {
      await api(URL, { innings, over, bucket }, tokenStore.get() ?? undefined);
      setMine((old) => [{ innings, over, bucket, points: null }, ...old]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Request failed');
    } finally {
      setBusy(false);
    }
  }

  return { mine, error, busy, predict };
}
