import type { Leader } from '../../../../shared/prediction';
import Card from '../../components/ui/Card';
import EmptyState from '../../components/ui/EmptyState';

export default function Leaderboard({ leaders, myId }: { leaders: Leader[] | null; myId?: number }) {
  return (
    <Card title="Leaderboard" aside="Top 20">
      {!leaders ? (
        <EmptyState message="Loading…" />
      ) : leaders.length === 0 ? (
        <EmptyState message="No scores yet. Points appear when a predicted over ends." />
      ) : (
        <ol className="list">
          {leaders.map((l) => {
            // Fans with equal points share a rank.
            const rank = leaders.findIndex((other) => other.points === l.points) + 1;
            return (
              <li key={l.userId} className={l.userId === myId ? 'leader-row me' : 'leader-row'}>
                <span className="rank"><span className="sr-only">Rank </span>{rank}</span>
                <div>
                  <p><strong>{l.name}</strong>{l.userId === myId && <span className="tag">you</span>}</p>
                  <p className="meta">{l.exact} exact</p>
                </div>
                <strong>{l.points} pts</strong>
              </li>
            );
          })}
        </ol>
      )}
    </Card>
  );
}
