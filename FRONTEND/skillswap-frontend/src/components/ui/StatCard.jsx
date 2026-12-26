const StatCard = ({ label, value, sub, icon: Icon, accent = "deep" }) => {
  const accentMap = {
    deep: "bg-deep/10 text-deep",
    coral: "bg-coral/10 text-coral",
    emerald: "bg-emerald-50 text-emerald-700",
    amber: "bg-amber-50 text-amber-700",
    sky: "bg-sky-50 text-sky-700",
    red: "bg-red-50 text-red-700",
  }

  return (
    <div className="bg-white border border-paper-dim rounded-2xl p-5 shadow-xs card-lift hover:border-deep/20 relative overflow-hidden">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="font-mono text-[11px] uppercase tracking-wider text-moss mb-1.5 truncate">{label}</p>
          <p className="font-display text-2xl sm:text-3xl font-semibold text-ink tabular-nums">{value}</p>
          {sub && <p className="font-body text-xs text-moss mt-1.5">{sub}</p>}
        </div>
        {Icon && (
          <div className={`w-11 h-11 rounded-xl ring-1 ring-inset ring-black/5 flex items-center justify-center shrink-0 ${accentMap[accent] || accentMap.deep}`}>
            <Icon className="w-5 h-5" />
          </div>
        )}
      </div>
    </div>
  )
}

export default StatCard
