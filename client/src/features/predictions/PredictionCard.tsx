import { useState, type FormEvent } from 'react';
import { BUCKETS } from '../../../../server/src/modules/predictions/scoring.service';

export type Over = { innings: number; over: number };
export type Pick = Over & { bucket: number; runs: number | null; points: number | null };

// Over numbers repeat in the second innings, so say which innings it is.
export const overName = (o: Over) => (o.innings === 2 ? `Over ${o.over} (2nd innings)` : `Over ${o.over}`);

type Props = {
  open: Over;
  pick: Pick | undefined; // your pick for the open over, if you made one
  ballsLeft: number | null; // legal balls left before the open over starts
  canPredict: boolean;
  onSubmit: (bucket: number) => Promise<void>;
};

export default function PredictionCard({ open, pick, ballsLeft, canPredict, onSubmit }: Props) {
  const [choice, setChoice] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const selected = pick ? pick.bucket : choice;

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (choice === null) return;
    setBusy(true);
    await onSubmit(choice);
    setBusy(false);
  }

  return (
    <section className="card" aria-labelledby="predict-heading">
      <div className="row">
        <div>
          <h2 id="predict-heading">Predict next over</h2>
          <p className="muted">{overName(open)}</p>
        </div>
        {ballsLeft !== null && (
          <p className="chip">
            {ballsLeft === 0 ? 'Locks next ball' : `${ballsLeft} ball${ballsLeft === 1 ? '' : 's'} left`}
          </p>
        )}
      </div>

      <form onSubmit={submit}>
        <fieldset disabled={!canPredict || !!pick || busy}>
          <legend>How many runs will be scored in over {open.over}?</legend>
          {BUCKETS.map((label, i) => (
            <label key={label} className={selected === i ? 'option selected' : 'option'}>
              <input type="radio" name="bucket" checked={selected === i} onChange={() => setChoice(i)} />
              {label} runs
            </label>
          ))}
        </fieldset>
        {pick ? (
          <p role="status" className="saved">
            Your pick is saved: {BUCKETS[pick.bucket]} runs
          </p>
        ) : canPredict ? (
          <button disabled={choice === null || busy}>{busy ? 'Saving…' : 'Submit prediction'}</button>
        ) : (
          <p className="muted">Only fan accounts can make predictions.</p>
        )}
      </form>
      <p className="muted">10 points for the right range, 3 for the range next to it.</p>
    </section>
  );
}
