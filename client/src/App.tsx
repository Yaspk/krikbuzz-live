import { useEffect, useState } from 'react';
import { api, tokenStore, type User } from './api';
import AuthForm from './components/AuthForm';
import BallFeed from './components/BallFeed';
import Scoreboard from './components/Scoreboard';
import { matchView } from './matchView';
import { useMatchSocket } from './useMatchSocket';
import { useTeams } from './useTeams';

export default function App() {
  const { balls, connected } = useMatchSocket('demo');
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
          <BallFeed balls={view.recent} />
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
    </main>
  );
}
