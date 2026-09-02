// Simple horizontal tab bar shared by both dashboards.
// tabs: [{ id, label }]
const Tabs = ({ tabs, active, onChange }) => (
  <div className="flex gap-1 border-b border-paper-dim mb-8 overflow-x-auto">
    {tabs.map((tab) => (
      <button
        key={tab.id}
        onClick={() => onChange(tab.id)}
        className={`font-body text-sm font-medium px-4 py-3 border-b-2 whitespace-nowrap transition-colors
          ${
            active === tab.id
              ? "border-coral text-coral"
              : "border-transparent text-moss hover:text-ink"
          }`}
      >
        {tab.label}
      </button>
    ))}
  </div>
)

export default Tabs
