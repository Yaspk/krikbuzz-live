import { ballLabel, describeBall, type FeedBall } from '../matchView';

export default function BallFeed({ balls }: { balls: FeedBall[] }) {
  return (
    <section className="card" aria-labelledby="feed-heading">
      <h2 id="feed-heading">Ball by ball</h2>
      <table className="feed" aria-labelledby="feed-heading">
        <thead>
          <tr>
            <th scope="col" title="Sequence number">#</th>
            <th scope="col">Over</th>
            <th scope="col">Delivery</th>
            <th scope="col" className="score-after">Score</th>
          </tr>
        </thead>
        <tbody>
          {balls.map((b) => (
            <tr key={b.seq}>
              <td className="num">{b.seq}</td>
              <td className="num">{ballLabel(b)}</td>
              <td>
                {describeBall(b)}
                {b.commentary && <p className="muted">{b.commentary}</p>}
              </td>
              <td className="num score-after">{b.scoreAfter}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
