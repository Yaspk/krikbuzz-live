import { BUCKETS } from '../../../../server/src/modules/predictions/scoring.service';
import { overName, type Over, type Pick } from './PredictionCard';

export default function PickList({ picks, open }: { picks: Pick[]; open: Over }) {
  return (
    <ul className="list">
      {picks.map((p, i) => {
        const isOpen = p.points === null && p.innings === open.innings && p.over === open.over;
        const status =
          p.points === null ? (isOpen ? 'Waiting' : 'Locked') : p.runs === null ? 'Not bowled' : `+${p.points} pts`;
        return (
          // The same over number comes round again in a new match, so add the position.
          <li key={`${p.innings}-${p.over}-${i}`}>
            <div>
              <strong>{overName(p)}</strong>
              <p className="muted">
                Your pick: {BUCKETS[p.bucket]}
                {p.runs !== null && ` · Actual: ${p.runs}`}
              </p>
            </div>
            <span className={p.points ? 'chip good' : 'chip'}>{status}</span>
          </li>
        );
      })}
    </ul>
  );
}
