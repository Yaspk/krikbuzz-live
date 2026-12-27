import { useEffect, useState } from 'react';

export const TABS = ['live', 'predictions', 'chat', 'ask', 'profile'] as const;
export type Tab = (typeof TABS)[number];

const readTab = (): Tab => TABS.find((tab) => `#${tab}` === location.hash) ?? 'live';

// The open tab is kept in the address, so the Back button works.
export function useHashTab() {
  const [tab, setTab] = useState(readTab);

  useEffect(() => {
    const update = () => setTab(readTab());
    window.addEventListener('hashchange', update);
    return () => window.removeEventListener('hashchange', update);
  }, []);

  return tab;
}
