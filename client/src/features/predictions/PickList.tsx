import Card from '../../components/ui/Card';
import EmptyState from '../../components/ui/EmptyState';
import type { Pick } from './usePredictions';

export default function PickList({ picks, loggedIn, error }: { picks: Pick[]; loggedIn: boolean; error: string }) {
  return (
    <Card title="My picks" aside="Last 5">
      {!loggedIn ? (
        <EmptyState message="Log in to see your picks.">
          <a className="button" href="#profile">Log in</a>
        </EmptyState>
      ) : picks.length === 0 ? (
        <EmptyState message={error || 'No picks yet. Predict the next over.'} />
      ) : (
        <ul className="list">
          {picks.map((p, i) => (
            <li key={i} className="pick-row">
              <div>
                <p><strong>Over {p.over}</strong> <span className="meta">Innings {p.innings}</span></p>
                <p className="meta">
                  You picked {p.bucket}
                  {p.actualRuns != null && ` · ${p.actualRuns} runs scored`}
                </p>
              </div>
              <span className={p.points === null ? 'pill' : 'pill scored'}>
                {p.points === null ? 'Waiting' : `+${p.points} pts`}
              </span>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
