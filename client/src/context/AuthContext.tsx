import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { api, ApiError, type User } from '../services/api';
import { tokenStore } from '../services/tokenStore';

type Auth = {
  user: User | null;
  token: string | null;
  loading: boolean; // true while a saved session is being checked
  signup: (fields: object) => Promise<void>;
  login: (fields: object, remember: boolean) => Promise<void>;
  logout: () => void;
};

const AuthContext = createContext<Auth | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState(tokenStore.get);
  const [loading, setLoading] = useState(() => tokenStore.get() !== null);

  const logout = useCallback(() => {
    tokenStore.clear();
    setToken(null);
    setUser(null);
  }, []);

  // Restore the session after a page reload.
  useEffect(() => {
    const saved = tokenStore.get();
    if (!saved) return;
    api<{ user: User }>('/api/auth/me', undefined, saved)
      .then((data) => setUser(data.user))
      // Only forget the token if the server rejected it, not when the network is down.
      .catch((err) => { if (err instanceof ApiError && err.status === 401) logout(); })
      .finally(() => setLoading(false));
  }, [logout]);

  async function start(path: string, fields: object, remember: boolean) {
    const data = await api<{ token: string; user: User }>(path, fields);
    tokenStore.set(data.token, remember);
    setToken(data.token);
    setUser(data.user);
  }

  const value: Auth = {
    user,
    token,
    loading,
    signup: (fields) => start('/api/auth/signup', fields, true),
    login: (fields, remember) => start('/api/auth/login', fields, remember),
    logout,
  };
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const auth = useContext(AuthContext);
  if (!auth) throw new Error('useAuth needs an AuthProvider');
  return auth;
}
