import { useEffect, useState } from 'react';

const ROUTES = ['live', 'predictions', 'profile', 'login', 'signup', 'forgot-password'] as const;
export type Route = (typeof ROUTES)[number];

// The screen is kept in the address (#/login), so the phone's back button works.
const current = (): Route => ROUTES.find((r) => location.hash === `#/${r}`) ?? 'live';

export const go = (route: Route) => {
  location.hash = `/${route}`;
};

export function useRoute() {
  const [route, setRoute] = useState(current);
  useEffect(() => {
    const onChange = () => setRoute(current());
    window.addEventListener('hashchange', onChange);
    return () => window.removeEventListener('hashchange', onChange);
  }, []);
  return route;
}
