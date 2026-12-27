// "Remember me" keeps the token after the browser closes (localStorage).
// Without it the token lasts only for this tab (sessionStorage).
// Storage can be blocked by the browser, so never let it crash the app.
export const tokenStore = {
  get() {
    try { return localStorage.getItem('token') ?? sessionStorage.getItem('token'); } catch { return null; }
  },
  set(token: string, remember: boolean) {
    try {
      this.clear();
      (remember ? localStorage : sessionStorage).setItem('token', token);
    } catch { /* the user stays logged in until reload */ }
  },
  clear() {
    try {
      localStorage.removeItem('token');
      sessionStorage.removeItem('token');
    } catch { /* nothing to remove */ }
  },
};
