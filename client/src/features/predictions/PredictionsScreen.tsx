import { useState } from 'react';
import type { Leader } from '../../../../shared/prediction';
import SegmentedControl from '../../components/ui/SegmentedControl';
import type { MatchView } from '../live/matchView';
import Leaderboard from './Leaderboard';
import LockedOver from './LockedOver';
import NextOverCard from './NextOverCard';
import PickList from './PickList';
import { usePredictions } from './usePredictions';

const SECTIONS = ['Predict', 'My picks', 'Leaderboard'] as const;

type Props = { view: MatchView; leaders: Leader[] | null; userId?: number };

export default function PredictionsScreen({ view, leaders, userId }: Props) {
  const [section, setSection] = useState<(typeof SECTIONS)[number]>('Predict');
  const { open, latest, overDone } = view;
  const loggedIn = userId !== undefined;
  const { mine, error, busy, predict } = usePredictions(
    loggedIn,
    `${open.innings}.${open.over}.${JSON.stringify(leaders)}`,
  );

  const waiting = (innings: number, over: number) =>
    mine.find((p) => p.innings === innings && p.over === over && p.points === null);

  return (
    <>
      <SegmentedControl label="Predictions sections" options={SECTIONS} value={section} onChange={setSection} />

      {section === 'Predict' && (
        <>
          {!overDone && (
            <LockedOver over={latest.over} pick={waiting(latest.innings, latest.over)?.bucket} loggedIn={loggedIn} />
          )}
          <NextOverCard
            key={`${open.innings}.${open.over}`}
            innings={open.innings}
            over={open.over}
            picked={waiting(open.innings, open.over)?.bucket}
            loggedIn={loggedIn}
            busy={busy}
            error={error}
            onSubmit={(bucket) => void predict(open.innings, open.over, bucket)}
          />
        </>
      )}
      {section === 'My picks' && <PickList picks={mine} loggedIn={loggedIn} error={error} />}
      {section === 'Leaderboard' && <Leaderboard leaders={leaders} myId={userId} />}
    </>
  );
}
