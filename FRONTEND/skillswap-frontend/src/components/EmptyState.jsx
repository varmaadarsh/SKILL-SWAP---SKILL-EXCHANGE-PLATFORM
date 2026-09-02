// Honest placeholder for features that aren't built yet. No fake data, no
// fake buttons that go nowhere — just a clear "this is coming, here's when."
const EmptyState = ({ icon, title, description, eta }) => (
  <div className="bg-white border border-dashed border-paper-dim rounded-2xl p-10 text-center">
    {icon && <div className="text-3xl mb-3">{icon}</div>}
    <p className="font-display text-xl text-ink mb-2">{title}</p>
    <p className="font-body text-sm text-moss max-w-sm mx-auto">{description}</p>
    {eta && (
      <span className="inline-block mt-4 font-mono text-xs text-moss/70 italic border border-paper-dim rounded-full px-3 py-1">
        {eta}
      </span>
    )}
  </div>
)

export default EmptyState
