import { useEffect, useRef } from 'react';
import BottomNav from './components/navigation/BottomNav';
import { useAuth } from './context/AuthContext';
import { matchView } from './features/live-feed/matchView';
import { useMatchSocket } from './hooks/useMatchSocket';
import { useTeams } from './hooks/useTeams';
import ForgotPassword from './pages/auth/ForgotPassword';
import Login from './pages/auth/Login';
import Signup from './pages/auth/Signup';
import LiveMatch from './pages/fan/LiveMatch';
import Predictions from './pages/fan/Predictions';
import Profile from './pages/fan/Profile';
import { go, useRoute, type Route } from './routes/useRoute';

export default function App() {
  const route = useRoute();
  const { user, token, loading, logout } = useAuth();
  const { balls, connected } = useMatchSocket('demo');
  const { teams, error, retry } = useTeams('demo');
  const view = matchView(balls);

  const isAuthRoute = route === 'login' || route === 'signup' || route === 'forgot-password';
  // Where to return to after logging in.
  const returnTo = useRef<Route>('live');
  if (!isAuthRoute) returnTo.current = route;

  useEffect(() => {
    if (user && isAuthRoute) go(returnTo.current);
  }, [user, isAuthRoute]);

  if (!user && !loading) {
    if (route === 'signup') return <Signup />;
    if (route === 'forgot-password') return <ForgotPassword />;
    if (route === 'login' || route === 'profile') return <Login />;
  }

  return (
    <>
      <header className="app-bar">
        <h1>KrikBuzz</h1>
        <p role="status" className={connected ? 'badge live' : 'badge'}>
          {connected ? 'Live' : 'Reconnecting…'}
        </p>
      </header>

      <main>
        {route === 'live' && (
          <LiveMatch teams={teams} view={view} connected={connected} error={error} retry={retry} />
        )}
        {(route === 'predictions' || route === 'profile') && loading && (
          <p className="card" role="status">Checking your account…</p>
        )}
        {route === 'predictions' && !loading &&
          (user && token ? (
            <Predictions user={user} token={token} view={view} onExpired={logout} />
          ) : (
            <div className="card">
              <h2>Predictions</h2>
              <p>Log in to predict the next over and join the leaderboard.</p>
              <button onClick={() => go('login')}>Log in or sign up</button>
            </div>
          ))}
        {route === 'profile' && !loading && <Profile />}
      </main>

      <BottomNav screen={route === 'predictions' || route === 'profile' ? route : 'live'} onChange={go} />
    </>
  );
}
