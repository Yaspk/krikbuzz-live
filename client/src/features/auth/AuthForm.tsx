import { useState, type FormEvent } from 'react';
import { api, type User } from '../../lib/api';

export default function AuthForm({ onLogin }: { onLogin: (token: string, user: User) => void }) {
  const [isSignup, setIsSignup] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = Object.fromEntries(new FormData(event.currentTarget));
    setBusy(true);
    setError('');
    try {
      const path = isSignup ? '/api/auth/signup' : '/api/auth/login';
      const data = await api<{ token: string; user: User }>(path, fields);
      onLogin(data.token, data.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Request failed');
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit}>
      <h2>{isSignup ? 'Create account' : 'Log in'}</h2>
      {isSignup && (
        <label>Name <input name="name" autoComplete="name" required maxLength={40} /></label>
      )}
      <label>Email <input name="email" type="email" autoComplete="email" required /></label>
      <label>
        Password
        <input
          name="password"
          type="password"
          autoComplete={isSignup ? 'new-password' : 'current-password'}
          required
          minLength={8}
        />
      </label>
      {error && <p role="alert">{error}</p>}
      <button disabled={busy}>{busy ? 'Please wait…' : isSignup ? 'Sign up' : 'Log in'}</button>
      <button type="button" onClick={() => setIsSignup(!isSignup)}>
        {isSignup ? 'I have an account' : 'Create an account'}
      </button>
    </form>
  );
}
