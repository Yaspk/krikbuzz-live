import { useState } from 'react';
import type { Leader } from '../../../../shared/prediction';
import { api, tokenStore, type User } from '../../lib/api';
import WicketAlertsCard from '../alerts/WicketAlertsCard';
import AuthForm from './AuthForm';

type Props = {
  user: User | null;
  leaders: Leader[] | null;
  onLogin: (token: string, user: User) => void;
  onLogout: () => void;
};

export default function ProfileScreen({ user, leaders, onLogin, onLogout }: Props) {
  const [message, setMessage] = useState('');

  if (!user) {
    return (
      <section className="card">
        <AuthForm onLogin={onLogin} />
      </section>
    );
  }

  const standing = leaders?.find((l) => l.userId === user.id);

  async function bowl() {
    setMessage('');
    try {
      await api('/api/matches/demo/simulate', {}, tokenStore.get() ?? undefined);
      setMessage('Ball bowled');
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Request failed');
    }
  }

  return (
    <>
      <section className="card profile">
        <span className="crest" aria-hidden="true">{user.name[0].toUpperCase()}</span>
        <div>
          <h2>{user.name}</h2>
          <p className="muted">{user.email}</p>
          <p className="role">{user.role === 'admin' ? 'Admin' : 'Fan'}</p>
        </div>
      </section>

      <section className="card" aria-labelledby="stats-heading">
        <h2 id="stats-heading">My stats</h2>
        <p>
          {standing
            ? `${standing.points} points, ${standing.exact} exact picks`
            : 'No leaderboard points to show yet.'}
        </p>
      </section>

      <WicketAlertsCard />

      {/* Hiding this is only for tidiness. The server is what checks the role. */}
      {user.role === 'admin' && (
        <section className="card" aria-labelledby="admin-heading">
          <h2 id="admin-heading">Admin</h2>
          <button onClick={bowl}>Bowl a ball</button>
          <p role="status">{message}</p>
        </section>
      )}

      <button className="danger" onClick={onLogout}>Log out</button>
    </>
  );
}
