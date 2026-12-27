import { useEffect, useState, type FormEvent } from 'react';
import { BUCKETS, type Bucket, type Leader } from '../../../../shared/prediction';
import type { MatchView } from '../live/matchView';
import Leaderboard from './Leaderboard';
import { usePredictions } from './usePredictions';

const SECTIONS = ['Predict', 'My picks', 'Leaderboard'] as const;

type Props = { view: MatchView; leaders: Leader[] | null; userId?: number };

export default function PredictionsScreen({ view, leaders, userId }: Props) {
  const [section, setSection] = useState<(typeof SECTIONS)[number]>('Predict');
  const [choice, setChoice] = useState<Bucket | null>(null);
  const { open, latest, overDone } = view;
  const loggedIn = userId !== undefined;
  const { mine, error, busy, predict } = usePredictions(
    loggedIn,
    `${open.innings}.${open.over}.${JSON.stringify(leaders)}`,
  );

  // Clear the selection when a new over opens.
  useEffect(() => setChoice(null), [open.innings, open.over]);

  const waiting = (innings: number, over: number) =>
    mine.find((p) => p.innings === innings && p.over === over && p.points === null);
  const picked = waiting(open.innings, open.over);

  function submit(event: FormEvent) {
    event.preventDefault();
    if (choice) void predict(open.innings, open.over, choice);
  }

  return (
    <>
      <div className="segments" role="group" aria-label="Predictions sections">
        {SECTIONS.map((name) => (
          <button key={name} aria-pressed={name === section} onClick={() => setSection(name)}>
            {name}
          </button>
        ))}
      </div>

      {section === 'Predict' && (
        <>
          {!overDone && (
            <p className="locked">
              🔒 Over {latest.over} is in progress and locked.
              {loggedIn && ` Your pick: ${waiting(latest.innings, latest.over)?.bucket ?? 'none'}`}
            </p>
          )}
          <form className="card" onSubmit={submit}>
            <fieldset disabled={!loggedIn || busy || !!picked}>
              <legend>
                How many runs in over {open.over}?
                <span className="muted">
                  Innings {open.innings}, balls {open.over - 1}.1 to {open.over - 1}.6. Locks when
                  the over starts.
                </span>
              </legend>
              {BUCKETS.map((bucket) => (
                <label key={bucket} className="option">
                  <input
                    type="radio"
                    name="bucket"
                    checked={(picked?.bucket ?? choice) === bucket}
                    onChange={() => setChoice(bucket)}
                  />
                  {bucket} runs
                </label>
              ))}
            </fieldset>
            {!loggedIn ? (
              <a className="button" href="#profile">Log in to predict</a>
            ) : picked ? (
              <p role="status">Saved. One pick per over, so it cannot be changed.</p>
            ) : (
              <button disabled={!choice || busy}>Submit prediction</button>
            )}
            {error && <p role="alert">{error}</p>}
            <p className="muted">Right bucket 10 points, neighbouring bucket 3, otherwise 0.</p>
          </form>
        </>
      )}

      {section === 'My picks' && (
        <section className="card" aria-label="My picks">
          {!loggedIn ? (
            <a className="button" href="#profile">Log in to see your picks</a>
          ) : mine.length === 0 ? (
            <p>{error || 'No picks yet.'}</p>
          ) : (
            <ul className="picks">
              {mine.map((p, i) => (
                <li key={i}>
                  <div>
                    <strong>Innings {p.innings}, over {p.over}</strong>
                    <p className="muted">
                      Your pick: {p.bucket}
                      {p.actualRuns != null && ` · Actual: ${p.actualRuns}`}
                    </p>
                  </div>
                  <span className="points">{p.points === null ? 'Waiting' : `+${p.points}`}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      {section === 'Leaderboard' && <Leaderboard leaders={leaders} myId={userId} />}
    </>
  );
}
