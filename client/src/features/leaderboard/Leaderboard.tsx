export type Row = { rank: number; name: string; points: number; overs: number; you: boolean };

export default function Leaderboard({ rows }: { rows: Row[] }) {
  if (rows.length === 0) {
    return <p className="muted">No points yet. The board fills when a predicted over finishes.</p>;
  }
  return (
    <table className="feed">
      <caption className="sr-only">Leaderboard</caption>
      <thead>
        <tr>
          <th scope="col">Rank</th>
          <th scope="col">Fan</th>
          <th scope="col" className="right">Overs</th>
          <th scope="col" className="right">Points</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((r, i) => (
          <tr key={i} className={r.you ? 'you' : ''}>
            <td className="num">{r.rank}</td>
            <td>{r.name}{r.you && ' (you)'}</td>
            <td className="num right">{r.overs}</td>
            <td className="num right"><strong>{r.points}</strong></td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
