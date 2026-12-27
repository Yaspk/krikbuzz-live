import BallFeed from './BallFeed';
import { ballMark, type MatchView } from './matchView';

export default function LiveScreen({ view }: { view: MatchView }) {
  const { batters, bowler, latest, thisOver, recent } = view;

  return (
    <>
      <section className="card players" aria-label="At the crease">
        <div>
          <h2>Batters</h2>
          {batters.map((b, i) => (
            <p key={b.name}>
              <span>{b.name}{i === 0 && <abbr title="on strike">*</abbr>}</span>
              <strong>{b.runs} ({b.balls})</strong>
            </p>
          ))}
        </div>
        <div>
          <h2>Bowler</h2>
          <p><span>{bowler.name}</span></p>
          <p>
            <strong>{bowler.wickets}/{bowler.runs}</strong>
            <span>{bowler.overs} ov</span>
          </p>
        </div>
      </section>

      <section className="card" aria-labelledby="over-heading">
        <h2 id="over-heading">Over {latest.over}</h2>
        <ol className="over">
          {thisOver.map((b) => (
            <li key={b.seq} className={b.wicket ? 'wicket' : b.runsBat >= 4 ? 'boundary' : ''}>
              {ballMark(b)}
            </li>
          ))}
        </ol>
      </section>

      <BallFeed balls={recent} />
    </>
  );
}
