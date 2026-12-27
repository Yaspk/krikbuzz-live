import { useCallback, useEffect, useState } from 'react';
import { api, tokenStore, type User } from './api';
import AuthForm from './components/AuthForm';
import BallFeed from './components/BallFeed';
import BottomNav, { type Screen } from './components/BottomNav';
import Predictions from './components/Predictions';
import Scoreboard from './components/Scoreboard';
import { matchView } from './matchView';
import { useMatchSocket } from './useMatchSocket';
import { useTeams } from './useTeams';

export default function App() {
  const { balls, connected } = useMatchSocket('demo');
  const { teams, error, retry } = useTeams('demo');
  const view = matchView(balls);
  const [user, setUser] = useState<User | null>(null);
  const [screen, setScreen] = useState<Screen>('live');
  const token = tokenStore.get();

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

  const logOut = useCallback(() => {
    tokenStore.set(null);
    setUser(null);
  }, []);

  return (
    <>
      <header className="app-bar">
        <h1>KrikBuzz</h1>
        <p role="status" className={connected ? 'badge live' : 'badge'}>
          {connected ? 'Live' : 'Reconnecting…'}
        </p>
      </header>

      <main>
        {screen === 'live' &&
          (error ? (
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
          ))}

        {screen === 'predictions' &&
          (user && token ? (
            <Predictions user={user} token={token} view={view} onExpired={logOut} />
          ) : (
            <div className="card">
              <h2>Predictions</h2>
              <p>Log in to predict the next over and join the leaderboard.</p>
              <button onClick={() => setScreen('profile')}>Log in or sign up</button>
            </div>
          ))}

        {screen === 'profile' && (
          <section className="card" aria-label="Your account">
            {user ? (
              <>
                <h2>{user.name}</h2>
                <p className="muted">{user.email}</p>
                <p><span className="chip">{user.role === 'admin' ? 'Admin' : 'Fan'}</span></p>
                <button onClick={logOut}>Log out</button>
              </>
            ) : (
              <AuthForm onLogin={logIn} />
            )}
          </section>
        )}
      </main>

      <BottomNav screen={screen} onChange={setScreen} />
    </>
  );
}
