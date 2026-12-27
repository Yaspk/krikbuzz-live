import BallFeed from './BallFeed';
import CreaseCard from './CreaseCard';
import type { MatchView } from './matchView';
import OverCard from './OverCard';

export default function LiveScreen({ view }: { view: MatchView }) {
  return (
    <>
      <CreaseCard batters={view.batters} bowler={view.bowler} />
      <OverCard over={view.latest.over} balls={view.thisOver} done={view.overDone} />
      <BallFeed balls={view.recent} />
    </>
  );
}
