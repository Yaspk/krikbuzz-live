import { useAuth } from '../../context/AuthContext';

export default function Profile() {
  const { user, logout } = useAuth();
  if (!user) return null;

  return (
    <section className="card" aria-label="Your account">
      <h2>{user.name}</h2>
      <p className="muted">{user.email}</p>
      <p><span className="chip">{user.role === 'admin' ? 'Admin' : 'Fan'}</span></p>
      <button onClick={logout}>Log out</button>
    </section>
  );
}
