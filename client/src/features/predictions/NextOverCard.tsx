import { useState, type FormEvent } from 'react';
import { BUCKETS, type Bucket } from '../../../../shared/prediction';
import Card from '../../components/ui/Card';

type Props = {
  innings: number;
  over: number;
  picked?: Bucket;
  loggedIn: boolean;
  busy: boolean;
  error: string;
  onSubmit: (bucket: Bucket) => void;
};

// The parent gives this a new `key` for each over, which clears the selection.
export default function NextOverCard({ innings, over, picked, loggedIn, busy, error, onSubmit }: Props) {
  const [choice, setChoice] = useState<Bucket | null>(null);

  function submit(event: FormEvent) {
    event.preventDefault();
    if (choice) onSubmit(choice);
  }

  return (
    <Card title={`Predict over ${over}`} aside={`Innings ${innings}`}>
      <form onSubmit={submit}>
        <fieldset disabled={!loggedIn || busy || !!picked}>
          <legend>How many runs will be scored?</legend>
          <div className="options">
            {BUCKETS.map((bucket) => (
              <label key={bucket} className="option">
                <input
                  type="radio"
                  name="bucket"
                  checked={(picked ?? choice) === bucket}
                  onChange={() => setChoice(bucket)}
                />
                <strong>{bucket}</strong>
                <span>runs</span>
              </label>
            ))}
          </div>
        </fieldset>

        {!loggedIn ? (
          <a className="button" href="#profile">Log in to predict</a>
        ) : picked ? (
          <p className="success" role="status">✓ Saved. One pick per over.</p>
        ) : (
          <button disabled={!choice || busy}>Submit prediction</button>
        )}
        {error && <p className="error" role="alert">{error}</p>}
      </form>
      <p className="meta">
        Locks when the over starts. Right bucket 10 points, neighbouring bucket 3, otherwise 0.
      </p>
    </Card>
  );
}
