import { CheckCircle2, ArrowLeftRight } from "lucide-react"

// Shared two-panel shell for every auth screen: brand panel on the left
// (the "swap" signature motif), the actual form card on the right.
const AuthLayout = ({ eyebrow, title, subtitle, children }) => {
  return (
    <div className="min-h-screen w-full bg-paper flex">
      {/* Brand panel */}
      <div className="hidden lg:flex lg:w-5/12 relative deep-mesh text-paper flex-col justify-between p-12 overflow-hidden">
        <SwapMark />
        <div className="relative z-10">
          <a href="/" className="inline-flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-xl bg-white/10 border border-white/15 flex items-center justify-center">
              <ArrowLeftRight className="w-4.5 h-4.5 text-coral" />
            </span>
            <span className="font-display text-2xl tracking-tight font-semibold text-white">
              Skill<span className="text-coral">Swap</span>
            </span>
          </a>
          <h1 className="font-display text-4xl xl:text-[44px] leading-[1.1] mt-14 max-w-sm font-semibold text-white">
            Teach what you know.
            <br />
            <span className="text-coral italic font-medium">Learn what you don't.</span>
          </h1>
          <p className="font-body text-paper/75 mt-5 max-w-sm text-sm leading-relaxed">
            No money changes hands here — just verified mentorship, live classes, and skills traded one for one.
          </p>

          <ul className="mt-8 space-y-2.5 text-xs font-body text-paper/85">
            {[
              "Per-skill mentor verification with coding tests",
              "Zoom-style 1:1 live classes & real-time chat",
              "Multi-language LeetCode-style coding assignments",
            ].map((item) => (
              <li key={item} className="flex items-center gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
        <p className="relative z-10 font-mono text-[11px] text-paper/50">
          © {new Date().getFullYear()} Skill Swap · Peer Learning Ecosystem
        </p>
      </div>

      {/* Form panel */}
      <div className="flex-1 flex items-center justify-center p-6 sm:p-10 hero-mesh">
        <div className="w-full max-w-md bg-white/95 backdrop-blur border border-paper-dim rounded-3xl p-7 sm:p-9 shadow-premium animate-fade-up">
          <div className="lg:hidden mb-6">
            <a href="/" className="inline-flex items-center gap-2">
              <span className="w-8 h-8 rounded-lg bg-deep flex items-center justify-center">
                <ArrowLeftRight className="w-4 h-4 text-coral" />
              </span>
              <span className="font-display text-2xl text-deep tracking-tight font-semibold">
                Skill<span className="text-coral">Swap</span>
              </span>
            </a>
          </div>
          {eyebrow && (
            <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-coral font-semibold mb-2">
              {eyebrow}
            </p>
          )}
          <h2 className="font-display text-3xl text-ink font-semibold">{title}</h2>
          {subtitle && <p className="font-body text-sm text-moss mt-2 mb-7">{subtitle}</p>}
          {!subtitle && <div className="mb-7" />}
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
    className="absolute -right-24 -bottom-24 w-[420px] h-[420px] opacity-[0.07] pointer-events-none"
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
