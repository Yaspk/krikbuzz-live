import type { InningsSummary } from '../../../../shared/summary';
import Card from '../../components/ui/Card';
import HighlightList from './HighlightList';
import SummaryScore from './SummaryScore';

export default function SummaryCard({ summary }: { summary: InningsSummary }) {
  return (
    <Card title="Innings summary" aside={summary.innings === 1 ? '1st innings' : '2nd innings'}>
      <SummaryScore team={summary.team} score={summary.score} result={summary.result} />
      <HighlightList highlights={summary.highlights} />
    </Card>
  );
}
