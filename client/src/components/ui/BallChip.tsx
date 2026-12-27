import type { Ball } from '../../../../shared/scorecard';
import { ballMark } from '../../features/live/matchView';

// The round mark for one delivery. Colour is never the only clue: the text says it too.
export default function BallChip({ ball }: { ball: Ball }) {
  const kind = ball.wicket ? 'wicket' : ball.runsBat >= 4 ? 'boundary' : ball.extraType ? 'extra' : '';
  return <span className={`chip ${kind}`}>{ballMark(ball)}</span>;
}
