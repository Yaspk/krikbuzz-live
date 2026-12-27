import { useCallback, useEffect, useState } from 'react';
import { api, ApiError, type User } from '../../services/api';
import type { MatchView } from '../../features/live-feed/matchView';
import Leaderboard, { type Row } from '../../features/leaderboard/Leaderboard';
import PickList from '../../features/predictions/PickList';
import PredictionCard, { overName, type Over, type Pick } from '../../features/predictions/PredictionCard';
import { BUCKETS } from '../../../../server/src/modules/predictions/scoring.service';

type Data = { open: Over; mine: Pick[]; leaderboard: Row[] };

const TABS = ['Predict', 'My predictions', 'Leaderboard'] as const;

type Props = { user: User; token: string; view: MatchView | null; onExpired: () => void };

export default function Predictions({ user, token, view, onExpired }: Props) {
  const [tab, setTab] = useState<(typeof TABS)[number]>('Predict');
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState('');

  const legalBalls = view ? view.thisOver.filter((b) => !b.extraType).length : 0;
  // Changes when a new over starts or an over finishes: the moments when the data changes.
  const overKey = view ? `${view.latest.innings}-${view.latest.over}-${legalBalls === 6}` : 'start';

  const fail = useCallback(
    (err: unknown) => {
      if (err instanceof ApiError && err.status === 401) onExpired();
      else setError(err instanceof Error ? err.message : 'Request failed');
    },
    [onExpired],
  );

  const load = useCallback(
    () => api<Data>('/api/matches/demo/predictions', undefined, token).then(setData),
    [token],
  );

  useEffect(() => {
    setError('');
    load().catch(fail);
  }, [load, fail, overKey]);

  async function submit(bucket: number) {
    setError('');
    try {
      await api('/api/matches/demo/predictions', { ...data!.open, bucket }, token);
    } catch (err) {
      fail(err);
    }
    await load().catch(fail);
  }

  function retry() {
    setError('');
    load().catch(fail);
  }

  if (!data) {
    return error ? (
      <div className="card" role="alert">
        <p>{error}</p>
        <button onClick={retry}>Try again</button>
      </div>
    ) : (
      <p className="card" role="status">Loading predictions…</p>
    );
  }

  const { open, mine, leaderboard } = data;
  const isSame = (p: Pick, o: Over) => p.points === null && p.innings === o.innings && p.over === o.over;

  // The over being bowled now: it can no longer be predicted or changed.
  const live = view && legalBalls < 6 ? { innings: view.latest.innings, over: view.latest.over } : null;
  const liveLocked = live && !(live.innings === open.innings && live.over === open.over) ? live : null;
  const livePick = liveLocked && mine.find((p) => isSame(p, liveLocked));
  const liveRuns = view ? view.thisOver.reduce((sum, b) => sum + b.runsBat + b.extras, 0) : 0;

  const nextInSameInnings = view && open.innings === view.latest.innings && open.over === view.latest.over + 1;
  const finished = mine.filter((p) => p.points !== null).slice(0, 3);

  return (
    <>
      <h2 className="screen-title">Predictions</h2>
      <div className="tabs">
        {TABS.map((t) => (
          <button key={t} type="button" aria-pressed={tab === t} onClick={() => setTab(t)}>
            {t}
          </button>
        ))}
      </div>

      {error && <p className="card error" role="alert">{error}</p>}

      {tab === 'Predict' && (
        <>
          <PredictionCard
            // A new over gives a fresh form, so an old choice is never sent for it.
            key={`${open.innings}-${open.over}`}
            open={open}
            pick={mine.find((p) => isSame(p, open))}
            ballsLeft={nextInSameInnings ? 6 - legalBalls : null}
            canPredict={user.role === 'fan'}
            onSubmit={submit}
          />
          {liveLocked && (
            <section className="card locked" aria-label="Locked over">
              <h3>🔒 {overName(liveLocked)} is locked</h3>
              <p className="muted">
                {livePick ? `Your pick: ${BUCKETS[livePick.bucket]}` : 'You did not pick this over'} · {liveRuns} run
                {liveRuns === 1 ? '' : 's'} so far
              </p>
            </section>
          )}
          <section className="card" aria-labelledby="results-heading">
            <h2 id="results-heading">Recent results</h2>
            {finished.length ? (
              <PickList picks={finished} open={open} />
            ) : (
              <p className="muted">Your points appear here after a predicted over finishes.</p>
            )}
          </section>
        </>
      )}

      {tab === 'My predictions' && (
        <section className="card" aria-label="My predictions">
          {mine.length ? <PickList picks={mine} open={open} /> : <p className="muted">No predictions yet.</p>}
        </section>
      )}

      {tab === 'Leaderboard' && (
        <section className="card" aria-label="Leaderboard">
          <Leaderboard rows={leaderboard} />
        </section>
      )}
    </>
  );
}
