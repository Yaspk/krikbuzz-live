import BallChip from '../../components/ui/BallChip';
import { ballLabel, describeBall, type FeedBall } from './matchView';

export default function BallRow({ ball }: { ball: FeedBall }) {
  return (
    <li className="ball-row">
      <BallChip ball={ball} />
      <div>
        <p>{describeBall(ball)}</p>
        {ball.commentary && <p className="commentary">{ball.commentary}</p>}
        <p className="meta">
          Over {ballLabel(ball)} · Ball #{ball.seq}
        </p>
      </div>
      <strong aria-label={`Score ${ball.scoreAfter}`}>{ball.scoreAfter}</strong>
    </li>
  );
}
