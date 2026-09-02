// Shared two-panel shell for every auth screen: brand panel on the left
// (the "swap" signature motif), the actual form card on the right.
const AuthLayout = ({ eyebrow, title, subtitle, children }) => {
  return (
    <div className="min-h-screen w-full bg-paper flex">
      {/* Brand panel */}
      <div className="hidden lg:flex lg:w-5/12 relative bg-deep text-paper flex-col justify-between p-12 overflow-hidden">
        <SwapMark />
        <div className="relative z-10">
          <a href="/" className="font-display text-2xl tracking-tight">
            Skill<span className="text-coral">Swap</span>
          </a>
          <h1 className="font-display text-4xl leading-tight mt-16 max-w-sm">
            Teach what you know.
            <br />
            Learn what you don't.
          </h1>
          <p className="font-body text-paper/70 mt-4 max-w-sm">
            No money changes hands here — just skills, traded one for one.
          </p>
        </div>
        <p className="relative z-10 font-mono text-xs text-paper/50">
          © {new Date().getFullYear()} SkillSwap
        </p>
      </div>

      {/* Form panel */}
      <div className="flex-1 flex items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-md">
          <div className="lg:hidden mb-8">
            <a href="/" className="font-display text-2xl text-deep tracking-tight">
              Skill<span className="text-coral">Swap</span>
            </a>
          </div>
          {eyebrow && (
            <p className="font-mono text-xs uppercase tracking-widest text-coral mb-3">
              {eyebrow}
            </p>
          )}
          <h2 className="font-display text-3xl text-ink">{title}</h2>
          {subtitle && <p className="font-body text-moss mt-2 mb-8">{subtitle}</p>}
          {!subtitle && <div className="mb-8" />}
          {children}
        </div>
      </div>
    </div>
  )
}

// Two overlapping arrows - the exchange / swap signature, rendered big & faint
// as ambient background texture on the brand panel.
const SwapMark = () => (
  <svg
    className="absolute -right-24 -bottom-24 w-[420px] h-[420px] opacity-[0.08] pointer-events-none"
    viewBox="0 0 200 200"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    aria-hidden="true"
  >
    <path
      d="M40 70 H150 M150 70 L120 40 M150 70 L120 100"
      stroke="currentColor"
      strokeWidth="6"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M160 130 H50 M50 130 L80 100 M50 130 L80 160"
      stroke="currentColor"
      strokeWidth="6"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
)

export default AuthLayout
