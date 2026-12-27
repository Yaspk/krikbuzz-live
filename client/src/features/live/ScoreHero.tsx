import { initials } from '../../lib/initials';
import type { MatchView } from './matchView';

export default function ScoreHero({ teams, view }: { teams: [string, string]; view: MatchView }) {
  const { latest, score, target } = view;
  const batting = latest.innings - 1;

  return (
    <div className="hero">
      <div className="hero-row">
        <Team name={teams[0]} batting={batting === 0} />
        <div className="hero-score">
          <p>
            <span className="sr-only">{teams[batting]}: </span>
            {score.runs}/{score.wickets}
          </p>
          <span>Innings {latest.innings}</span>
        </div>
        <Team name={teams[1]} batting={batting === 1} />
      </div>

      <dl className="stats">
        <div><dt>Runs</dt><dd>{score.runs}</dd></div>
        <div><dt>Wickets</dt><dd>{score.wickets}</dd></div>
        <div><dt>Overs</dt><dd>{score.overs}</dd></div>
        <div><dt>Run rate</dt><dd>{score.runRate.toFixed(2)}</dd></div>
      </dl>

      {target !== null && (
        <p className="chase">
          {score.runs >= target ? 'Target reached' : `Needs ${target - score.runs} runs to win`}
        </p>
      )}
    </div>
  );
}

function Team({ name, batting }: { name: string; batting: boolean }) {
  return (
    <p className={batting ? 'team batting' : 'team'}>
      <span className="crest" aria-hidden="true">{initials(name)}</span>
      {name}
    </p>
  );
}
