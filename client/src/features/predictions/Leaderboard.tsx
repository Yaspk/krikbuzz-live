import type { Leader } from '../../../../shared/prediction';

export default function Leaderboard({ leaders, myId }: { leaders: Leader[] | null; myId?: number }) {
  return (
    <section className="card" aria-labelledby="leaders-heading">
      <h2 id="leaders-heading">Leaderboard</h2>
      {!leaders ? (
        <p>Loading…</p>
      ) : leaders.length === 0 ? (
        <p>No scores yet. Points appear when a predicted over ends.</p>
      ) : (
        <table className="feed" aria-labelledby="leaders-heading">
          <thead>
            <tr>
              <th scope="col">Rank</th>
              <th scope="col">Fan</th>
              <th scope="col">Exact</th>
              <th scope="col" className="score-after">Points</th>
            </tr>
          </thead>
          <tbody>
            {leaders.map((l) => (
              <tr key={l.userId}>
                {/* Fans with equal points share a rank. */}
                <td>{leaders.findIndex((other) => other.points === l.points) + 1}</td>
                <td>
                  {l.name}
                  {l.userId === myId && ' (you)'}
                </td>
                <td>{l.exact}</td>
                <td className="score-after">{l.points}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}
