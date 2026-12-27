import Card from '../../components/ui/Card';
import type { MatchView } from './matchView';

export default function CreaseCard({ batters, bowler }: Pick<MatchView, 'batters' | 'bowler'>) {
  return (
    <Card title="At the crease">
      <table className="table">
        <thead>
          <tr>
            <th scope="col">Batter</th>
            <th scope="col">Runs</th>
            <th scope="col">Balls</th>
            <th scope="col">Strike rate</th>
          </tr>
        </thead>
        <tbody>
          {batters.map((b, i) => (
            <tr key={b.name}>
              <th scope="row">
                {b.name}
                {i === 0 && <span className="tag">on strike</span>}
              </th>
              <td><strong>{b.runs}</strong></td>
              <td>{b.balls}</td>
              <td>{b.balls ? ((b.runs * 100) / b.balls).toFixed(0) : '–'}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <table className="table">
        <thead>
          <tr>
            <th scope="col">Bowler</th>
            <th scope="col">Overs</th>
            <th scope="col">Runs</th>
            <th scope="col">Wickets</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <th scope="row">{bowler.name}</th>
            <td>{bowler.overs}</td>
            <td>{bowler.runs}</td>
            <td><strong>{bowler.wickets}</strong></td>
          </tr>
        </tbody>
      </table>
    </Card>
  );
}
