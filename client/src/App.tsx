import { useEffect, useState } from 'react';
import { api, tokenStore, type User } from './api';
import AuthForm from './components/AuthForm';
import { useMatchSocket } from './useMatchSocket';

export default function App() {
  const { balls, connected } = useMatchSocket('demo');
  const latest = balls.at(-1);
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
      <h1>Krikbuzz Live</h1>
      <p role="status">{connected ? 'Live' : 'Reconnecting…'}</p>
      {latest && (
        <p>
          Ball {latest.seq}: over {latest.over}.{latest.ball}, {latest.bowler} to {latest.striker},{' '}
          {latest.wicket ? 'OUT' : `${latest.runsBat + latest.extras} run(s)`}
        </p>
      )}
      {user ? (
        <p>
          Logged in as {user.name} ({user.role}) <button onClick={logOut}>Log out</button>
        </p>
      ) : (
        <AuthForm onLogin={logIn} />
      )}
    </main>
  );
}
