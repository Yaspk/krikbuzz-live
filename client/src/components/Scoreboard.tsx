import { ballMark, describeBall, type MatchView } from '../matchView';

type Props = { teams: [string, string]; view: MatchView };

export default function Scoreboard({ teams, view }: Props) {
  const { latest, score, target, thisOver } = view;
  const team = teams[latest.innings - 1];

  return (
    <section className="card" aria-labelledby="score-heading">
      <h2 id="score-heading">{team}</h2>
      {/* aria-atomic makes screen readers read the whole score, not one digit */}
      <div aria-live="polite" aria-atomic="true">
        <p className="score">
          {score.runs}/{score.wickets}
        </p>
        <dl className="stats">
          <div><dt>Runs</dt><dd>{score.runs}</dd></div>
          <div><dt>Wickets</dt><dd>{score.wickets}</dd></div>
          <div><dt>Overs</dt><dd>{score.overs}</dd></div>
          <div><dt>Run rate</dt><dd>{score.runRate.toFixed(2)}</dd></div>
        </dl>
        {target !== null && (
          <p>{score.runs >= target ? 'Target reached' : `Needs ${target - score.runs} to win`}</p>
        )}
      </div>
      <p className="muted">{describeBall(latest)}</p>
      <h3>This over</h3>
      <ol className="over">
        {thisOver.map((b) => (
          <li key={b.seq} className={b.wicket ? 'wicket' : b.runsBat >= 4 ? 'boundary' : ''}>
            {ballMark(b)}
          </li>
        ))}
      </ol>
    </section>
  );
}
