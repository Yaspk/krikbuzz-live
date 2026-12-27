import { useEffect, useState } from 'react';
import { api, tokenStore, type User } from '../../lib/api';

export function useSession(connected: boolean) {
  const [user, setUser] = useState<User | null>(null);

  // Restore the session after a page reload, and again if the app was opened offline.
  useEffect(() => {
    const token = tokenStore.get();
    if (!token) return;
    api<{ user: User }>('/api/auth/me', undefined, token)
      .then((data) => setUser(data.user))
      // Only a rejected token is removed. Being offline must not log the fan out.
      .catch((err) => { if (err.message === 'Please log in') tokenStore.set(null); });
  }, [connected]);

  function logIn(token: string, loggedIn: User) {
    tokenStore.set(token);
    setUser(loggedIn);
  }

  function logOut() {
    tokenStore.set(null);
    setUser(null);
  }

  return { user, logIn, logOut };
}
