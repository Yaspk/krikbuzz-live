import BallFeed from '../../features/live-feed/BallFeed';
import type { MatchView } from '../../features/live-feed/matchView';
import Scoreboard from '../../features/live-feed/Scoreboard';

type Props = {
  teams: [string, string] | null;
  view: MatchView | null;
  connected: boolean;
  error: string;
  retry: () => void;
};

export default function LiveMatch({ teams, view, connected, error, retry }: Props) {
  if (error) {
    return (
      <div className="card" role="alert">
        <p>{error}</p>
        <button onClick={retry}>Try again</button>
      </div>
    );
  }
  if (!teams || (!view && !connected)) return <p className="card">Loading the match…</p>;
  if (!view) return <p className="card">No balls yet. The match will start shortly.</p>;
  return (
    <>
      <Scoreboard teams={teams} view={view} />
      <BallFeed balls={view.recent} />
    </>
  );
}
