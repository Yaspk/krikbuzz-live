import { useEffect, useState } from 'react';
import type { Leader } from '../../../../shared/prediction';
import { BUCKETS, type Bucket } from '../../../../shared/prediction';
import { api, tokenStore } from '../../lib/api';

type Mine = {
  innings: number;
  over: number;
  bucket: Bucket;
  points: number | null;
  actualRuns?: number | null;
};
type Props = {
  open: { innings: number; over: number };
  current: { innings: number; over: number; done: boolean };
  leaders: Leader[] | null;
  loggedIn: boolean;
};

const URL = '/api/matches/demo/predictions';

export default function PredictionCard({ open, current, leaders, loggedIn }: Props) {
  const [mine, setMine] = useState<Mine[]>([]);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  // Reload my picks when the open over changes or new points arrive.
  useEffect(() => {
    const token = tokenStore.get();
    setError('');
    if (!loggedIn || !token) return setMine([]);
    api<{ predictions: Mine[] }>(URL, undefined, token)
      .then((data) => setMine(data.predictions))
      .catch(() => setError('Could not load your predictions'));
  }, [open.innings, open.over, leaders, loggedIn]);

  // A pick without points is still waiting. Older matches are already scored.
  const waiting = (o: { innings: number; over: number }) =>
    mine.find((p) => p.innings === o.innings && p.over === o.over && p.points === null);
  const picked = waiting(open);
  const lockedPick = waiting(current);

  async function predict(bucket: Bucket) {
    setBusy(true);
    setError('');
    const prediction = { innings: open.innings, over: open.over, bucket };
    try {
      await api(URL, prediction, tokenStore.get() ?? undefined);
      setMine((old) => [{ ...prediction, points: null }, ...old]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Request failed');
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="card" aria-labelledby="predict-heading">
      <h2 id="predict-heading">Predictions</h2>
      {!current.done && (
        <p className="locked">
          🔒 Over {current.over} is in progress and locked.
          {loggedIn && ` Your pick: ${lockedPick?.bucket ?? 'none'}`}
        </p>
      )}
      <h3>Next: over {open.over}</h3>
      <p className="muted">
        Innings {open.innings}. How many runs? Right bucket 10 points, neighbouring bucket 3,
        otherwise 0.
      </p>
      {!loggedIn ? (
        <p>Log in below to predict.</p>
      ) : (
        <div className="choices" role="group" aria-label={`Runs in over ${open.over}`}>
          {BUCKETS.map((bucket) => (
            <button
              key={bucket}
              disabled={busy || !!picked}
              aria-pressed={picked?.bucket === bucket}
              onClick={() => predict(bucket)}
            >
              {bucket}
            </button>
          ))}
        </div>
      )}
      {picked && (
        <p>
          Saved: {picked.bucket} for over {open.over}. One pick per over, so it cannot be changed.
        </p>
      )}
      {error && <p role="alert">{error}</p>}
      {mine.length > 0 && (
        <ul className="picks">
          {mine.slice(0, 3).map((p, i) => (
            <li key={i}>
              Innings {p.innings}, over {p.over}: you picked {p.bucket}.{' '}
              {p.points === null ? (
                <strong>Waiting</strong>
              ) : (
                <>
                  {p.actualRuns != null ? `${p.actualRuns} runs scored` : 'No score'}:{' '}
                  <strong>+{p.points}</strong>
                </>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
