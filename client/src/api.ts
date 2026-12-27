export type User = { id: number; email: string; name: string; role: 'fan' | 'admin' };

export class ApiError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
  }
}

export async function api<T>(path: string, body?: unknown, token?: string): Promise<T> {
  const headers: Record<string, string> = {};
  if (body) headers['Content-Type'] = 'application/json';
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(path, {
    method: body ? 'POST' : 'GET',
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json();
  if (!res.ok) throw new ApiError(data.error ?? 'Request failed', res.status);
  return data as T;
}

// Storage can be blocked by the browser, so never let it crash the app.
export const tokenStore = {
  get() {
    try { return localStorage.getItem('token'); } catch { return null; }
  },
  set(token: string | null) {
    try {
      if (token) localStorage.setItem('token', token);
      else localStorage.removeItem('token');
    } catch { /* the user stays logged in until reload */ }
  },
};
