import ScoreHero from '../features/live/ScoreHero';
import type { MatchView } from '../features/live/matchView';
import { initials } from '../lib/initials';

type Props = {
  connected: boolean;
  teams: [string, string] | null;
  view: MatchView | null;
  compact: boolean;
};

export default function Header({ connected, teams, view, compact }: Props) {
  return (
    <header className={compact ? 'header compact' : 'header'}>
      <div className="header-inner">
        <div className="brand">
          <h1>Krikbuzz Live</h1>
          <p role="status" className={connected ? 'badge live' : 'badge'}>
            {connected ? 'Live' : 'Reconnecting…'}
          </p>
        </div>

        {/* aria-atomic makes screen readers read the whole score, not one digit. */}
        <div aria-live="polite" aria-atomic="true">
          {teams && view && (compact ? (
            <p className="score-line">
              <strong>
                {initials(teams[view.latest.innings - 1])} {view.score.runs}/{view.score.wickets}
              </strong>
              <span>{view.score.overs} overs</span>
              <span>RR {view.score.runRate.toFixed(2)}</span>
            </p>
          ) : (
            <ScoreHero teams={teams} view={view} />
          ))}
        </div>
      </div>
    </header>
  );
}
