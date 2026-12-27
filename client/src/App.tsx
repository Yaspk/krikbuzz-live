import { useEffect, useState } from 'react';
import { api, tokenStore, type User } from './api';
import AuthForm from './components/AuthForm';

export default function App() {
  const [status, setStatus] = useState('Connecting…');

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

  useEffect(() => {
    const protocol = location.protocol === 'https:' ? 'wss' : 'ws';
    const socket = new WebSocket(`${protocol}://${location.host}/ws?matchId=demo`);

    socket.onmessage = (event) => {
      const message = JSON.parse(event.data);
      if (message.type === 'hello') setStatus(`Connected to match: ${message.matchId}`);
    };
    socket.onclose = () => setStatus('Disconnected');

    // Close the socket when the component is removed.
    return () => {
      socket.onclose = null;
      socket.close();
    };
  }, []);

  return (
    <main>
      <h1>Krikbuzz Live</h1>
      <p role="status">{status}</p>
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
