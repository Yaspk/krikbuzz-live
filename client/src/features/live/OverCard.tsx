import type { Ball } from '../../../../shared/scorecard';
import BallChip from '../../components/ui/BallChip';
import Card from '../../components/ui/Card';

export default function OverCard({ over, balls, done }: { over: number; balls: Ball[]; done: boolean }) {
  const runs = balls.reduce((sum, b) => sum + b.runsBat + b.extras, 0);
  // Empty circles for the legal balls still to come.
  const left = done ? 0 : 6 - balls.filter((b) => !b.extraType).length;

  return (
    <Card title={`Over ${over}`} aside={`${runs} runs`}>
      <ol className="over">
        {balls.map((b) => (
          <li key={b.seq}><BallChip ball={b} /></li>
        ))}
        {Array.from({ length: left }, (_, i) => (
          <li key={`left-${i}`} aria-hidden="true"><span className="chip pending" /></li>
        ))}
      </ol>
    </Card>
  );
}
