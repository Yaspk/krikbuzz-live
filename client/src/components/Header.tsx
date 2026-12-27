import type { MatchView } from '../features/live/matchView';

type Props = {
  connected: boolean;
  teams: [string, string] | null;
  view: MatchView | null;
  compact: boolean;
};

const initials = (name: string) => name.split(' ').map((word) => word[0]).join('');

export default function Header({ connected, teams, view, compact }: Props) {
  return (
    <header className={compact ? 'header compact' : 'header'}>
      <div className="brand">
        <h1>Krikbuzz Live</h1>
        <p role="status" className={connected ? 'badge live' : 'badge'}>
          {connected ? '● Live' : 'Reconnecting…'}
        </p>
      </div>
      {teams && view && <Score teams={teams} view={view} compact={compact} />}
    </header>
  );
}

function Score({ teams, view, compact }: { teams: [string, string]; view: MatchView; compact: boolean }) {
  const { latest, score, target } = view;
  const batting = teams[latest.innings - 1];
  const chase =
    target === null ? '' : score.runs >= target ? 'Target reached' : `Needs ${target - score.runs} to win`;

  return (
    // aria-atomic makes screen readers read the whole score, not one digit.
    <div aria-live="polite" aria-atomic="true">
      {compact ? (
        <p className="score-line">
          <strong>
            {initials(batting)} {score.runs}/{score.wickets}
          </strong>{' '}
          ({score.overs} ov) · RR {score.runRate.toFixed(2)}
        </p>
      ) : (
        <>
          <div className="teams">
            {teams.map((team, i) => (
              <p key={team} className={i === latest.innings - 1 ? 'team batting' : 'team'}>
                <span className="crest" aria-hidden="true">{initials(team)}</span>
                {team}
              </p>
            ))}
            <p className="big-score">
              <span className="sr-only">{batting}: </span>
              {score.runs}/{score.wickets}
            </p>
          </div>
          <dl className="stats">
            <div><dt>Runs</dt><dd>{score.runs}</dd></div>
            <div><dt>Wickets</dt><dd>{score.wickets}</dd></div>
            <div><dt>Overs</dt><dd>{score.overs}</dd></div>
            <div><dt>Run rate</dt><dd>{score.runRate.toFixed(2)}</dd></div>
          </dl>
          {chase && <p className="chase">{chase}</p>}
        </>
      )}
    </div>
  );
}
