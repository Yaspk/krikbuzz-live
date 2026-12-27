import { useEffect, useState } from 'react';
import { api, tokenStore, type User } from './lib/api';
import AuthForm from './features/auth/AuthForm';
import BallFeed from './features/live/BallFeed';
import Leaderboard from './features/predictions/Leaderboard';
import PredictionCard from './features/predictions/PredictionCard';
import Scoreboard from './features/live/Scoreboard';
import { matchView } from './features/live/matchView';
import { useMatchSocket } from './features/live/useMatchSocket';
import { useTeams } from './features/live/useTeams';

export default function App() {
  const { balls, connected, leaders } = useMatchSocket('demo');
  const { teams, error, retry } = useTeams('demo');
  const view = matchView(balls);
  const [user, setUser] = useState<User | null>(null);

  // Restore the session after a page reload.
  useEffect(() => {
    const token = tokenStore.get();
    if (!token) return;
    api<{ user: User }>('/api/auth/me', undefined, token)
      .then((data) => setUser(data.user))
      .catch(() => tokenStore.set(null));
  }, []);

  function logIn(token: string, loggedIn: User) {
    tokenStore.set(token);
    setUser(loggedIn);
  }

  function logOut() {
    tokenStore.set(null);
    setUser(null);
  }

  return (
    <main>
      <header>
        <h1>Krikbuzz Live</h1>
        <p role="status" className={connected ? 'badge live' : 'badge'}>
          {connected ? 'Live' : 'Reconnecting…'}
        </p>
      </header>

      {error ? (
        <div className="card" role="alert">
          <p>{error}</p>
          <button onClick={retry}>Try again</button>
        </div>
      ) : !teams || (!view && !connected) ? (
        <p className="card">Loading the match…</p>
      ) : !view ? (
        <p className="card">No balls yet. The match will start shortly.</p>
      ) : (
        <>
          <Scoreboard teams={teams} view={view} />
          <PredictionCard
            open={view.open}
            current={{ innings: view.latest.innings, over: view.latest.over, done: view.overDone }}
            leaders={leaders}
            loggedIn={!!user}
          />
        </>
      )}

      <section className="card" aria-label="Your account">
        {user ? (
          <p>
            Logged in as {user.name} ({user.role}) <button onClick={logOut}>Log out</button>
          </p>
        ) : (
          <AuthForm onLogin={logIn} />
        )}
      </section>

      <Leaderboard leaders={leaders} myId={user?.id} />
      {view && <BallFeed balls={view.recent} />}
    </main>
  );
}
