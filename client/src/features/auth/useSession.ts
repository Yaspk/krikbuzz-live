import { useEffect, useState } from 'react';
import { api, tokenStore, type User } from '../../lib/api';

export function useSession() {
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

  return { user, logIn, logOut };
}
