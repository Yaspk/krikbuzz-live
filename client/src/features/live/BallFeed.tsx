import { useState } from 'react';
import Card from '../../components/ui/Card';
import BallRow from './BallRow';
import type { FeedBall } from './matchView';

const SHORT = 8;

export default function BallFeed({ balls }: { balls: FeedBall[] }) {
  const [all, setAll] = useState(false);

  return (
    <Card title="Ball by ball" aside="Newest first">
      <ul className="list">
        {(all ? balls : balls.slice(0, SHORT)).map((b) => (
          <BallRow key={b.seq} ball={b} />
        ))}
      </ul>
      {balls.length > SHORT && (
        <button className="secondary" aria-expanded={all} onClick={() => setAll(!all)}>
          {all ? 'Show fewer' : 'Show more balls'}
        </button>
      )}
    </Card>
  );
}
