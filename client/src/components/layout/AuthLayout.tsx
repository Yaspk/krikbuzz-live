import type { ReactNode } from 'react';

// Stadium background, logo and the white card shared by all the account screens.
export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <main className="auth">
      <a className="auth-back" href="#/live">← Live match</a>
      <header className="brand">
        <h1>
          <img src="/logos/krikbuzz.svg" alt="" width="62" height="48" />
          KrikBuzz
        </h1>
        <p>Live Cricket • Scores • Predictions • Chat</p>
      </header>
      <div className="auth-card">{children}</div>
    </main>
  );
}
