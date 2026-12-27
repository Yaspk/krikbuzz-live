import { TABS, type Tab } from '../lib/useHashTab';

const LABELS: Record<Tab, string> = {
  live: 'Live',
  predictions: 'Predict',
  chat: 'Chat',
  ask: 'Ask AI',
  profile: 'Profile',
};

// Small line icons, drawn for this app.
const ICONS: Record<Tab, string> = {
  live: 'M4 11l8-7 8 7v9h-5v-6H9v6H4z',
  predictions: 'M12 3a9 9 0 100 18 9 9 0 000-18zm0 5a4 4 0 100 8 4 4 0 000-8z',
  chat: 'M4 5h16v11H10l-5 4v-4H4z',
  ask: 'M12 3l2 7 7 2-7 2-2 7-2-7-7-2 7-2z',
  profile: 'M12 4a4 4 0 100 8 4 4 0 000-8zM4 21c1-5 15-5 16 0',
};

export default function TabBar({ tab }: { tab: Tab }) {
  return (
    <nav className="tabbar" aria-label="Main">
      {TABS.map((t) => (
        <a key={t} href={`#${t}`} aria-current={t === tab ? 'page' : undefined}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d={ICONS[t]} />
          </svg>
          {LABELS[t]}
        </a>
      ))}
    </nav>
  );
}
