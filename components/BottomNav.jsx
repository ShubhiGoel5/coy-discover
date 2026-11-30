const TABS = [
  { name: "Home", icon: "⌂" },
  { name: "Discover", icon: "✧" },
];

export function BottomNav({ current, onChange }) {
  return (
    <nav aria-label="Main navigation">
      {TABS.map((tab) => (
        <button
          key={tab.name}
          aria-current={current === tab.name ? "page" : undefined}
          onClick={() => onChange(tab.name)}
        >
          <span aria-hidden="true">{tab.icon}</span>
          {tab.name}
        </button>
      ))}
    </nav>
  );
}
