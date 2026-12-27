import Header from './components/Header';
import TabBar from './components/TabBar';
import AskScreen from './features/ask/AskScreen';
import ProfileScreen from './features/auth/ProfileScreen';
import { useSession } from './features/auth/useSession';
import ChatScreen from './features/chat/ChatScreen';
import LiveScreen from './features/live/LiveScreen';
import { matchView } from './features/live/matchView';
import { useMatchSocket } from './features/live/useMatchSocket';
import { useTeams } from './features/live/useTeams';
import OfflineNotice from './features/offline/OfflineNotice';
import { useSavedBalls } from './features/offline/useSavedBalls';
import PredictionsScreen from './features/predictions/PredictionsScreen';
import { useHashTab } from './lib/useHashTab';

export default function App() {
  // These live here, above the tabs, so switching tabs never drops the connection.
  const { balls: liveBalls, connected, leaders, summary, messages, chatError } = useMatchSocket('demo');
  const { teams, error, retry } = useTeams('demo');
  const { user, logIn, logOut } = useSession(connected);
  const tab = useHashTab();
  const { balls, fromDevice } = useSavedBalls(liveBalls, connected);
  const view = matchView(balls);

  // Shown on the tabs that need match data, until it arrives.
  const matchState = error && !teams ? (
    <div className="card" role="alert">
      <p>{error}</p>
      <button onClick={retry}>Try again</button>
    </div>
  ) : !view ? (
    <p className="card">{connected ? 'No balls yet. The match starts shortly.' : 'Loading the match…'}</p>
  ) : null;

  return (
    <>
      <Header connected={connected} teams={teams} view={view} compact={tab !== 'live'} />
      <main>
        {fromDevice && <OfflineNotice />}
        {tab === 'live' && (matchState ?? (view && <LiveScreen view={view} summary={summary} />))}
        {tab === 'predictions' &&
          (matchState ??
            (view && <PredictionsScreen view={view} leaders={leaders} userId={user?.id} />))}
        {tab === 'chat' && <ChatScreen messages={messages} error={chatError} userId={user?.id} />}
        {tab === 'ask' && <AskScreen loggedIn={!!user} />}
        {tab === 'profile' && (
          <ProfileScreen user={user} leaders={leaders} onLogin={logIn} onLogout={logOut} />
        )}
      </main>
      <TabBar tab={tab} />
    </>
  );
}
