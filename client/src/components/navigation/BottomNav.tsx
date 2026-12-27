const ITEMS = [
  { id: 'live', label: 'Live', icon: 'M3 11l9-8 9 8v10h-6v-6H9v6H3z' },
  { id: 'predictions', label: 'Predictions', icon: 'M12 2a10 10 0 100 20 10 10 0 000-20zm4 6l-2 6-6 2 2-6z' },
  { id: 'profile', label: 'Profile', icon: 'M12 12a5 5 0 100-10 5 5 0 000 10zm-9 10a9 7 0 0118 0z' },
] as const;

export type Screen = (typeof ITEMS)[number]['id'];

export default function BottomNav({ screen, onChange }: { screen: Screen; onChange: (s: Screen) => void }) {
  return (
    <nav className="bottom-nav" aria-label="Main">
      {ITEMS.map((item) => (
        <button
          key={item.id}
          type="button"
          aria-current={screen === item.id ? 'page' : undefined}
          onClick={() => onChange(item.id)}
        >
          <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
            <path d={item.icon} fill="currentColor" fillRule="evenodd" />
          </svg>
          {item.label}
        </button>
      ))}
    </nav>
  );
}
