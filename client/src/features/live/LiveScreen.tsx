import type { InningsSummary } from '../../../../shared/summary';
import SummaryCard from '../summary/SummaryCard';
import BallFeed from './BallFeed';
import CreaseCard from './CreaseCard';
import type { MatchView } from './matchView';
import OverCard from './OverCard';

type Props = { view: MatchView; summary: InningsSummary | null };

export default function LiveScreen({ view, summary }: Props) {
  return (
    <>
      {summary && <SummaryCard summary={summary} />}
      <CreaseCard batters={view.batters} bowler={view.bowler} />
      <OverCard over={view.latest.over} balls={view.thisOver} done={view.overDone} />
      <BallFeed balls={view.recent} />
    </>
  );
}
