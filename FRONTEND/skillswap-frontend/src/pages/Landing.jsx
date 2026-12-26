import { useEffect, useState } from "react"
import { Link, Navigate } from "react-router-dom"
import {
  Menu, X, ShieldCheck, BookOpen, Video, MessageSquare, Code2,
  ClipboardCheck, TrendingUp, Award, ArrowLeftRight, GraduationCap,
  CheckCircle2, ArrowRight, Star, Sparkles, Terminal, Play, Quote,
} from "lucide-react"
import { useAuth } from "../context/AuthContext.jsx"
import { getRoleHome } from "../utils/roleHome.js"
import api from "../api/axios.js"

const PLATFORM_FEATURES = [
  { icon: ShieldCheck, title: "Skill Verification", desc: "Mentors verify each skill separately via certificate analysis, coding tests, and demo reviews.", tone: "bg-emerald-50 text-emerald-700 ring-emerald-200/70" },
  { icon: BookOpen, title: "Structured Roadmaps", desc: "Every course ships with clear modules, topics, minutes, days, and learning outcomes.", tone: "bg-deep/5 text-deep ring-deep/15" },
  { icon: Video, title: "Live 1:1 Classes", desc: "Zoom-style WebRTC video, audio, screen sharing, whiteboard, and attendance tracking.", tone: "bg-coral/10 text-coral ring-coral/20" },
  { icon: MessageSquare, title: "Real-Time Chat", desc: "Direct messaging between learners and mentors with file sharing and instant unread badges.", tone: "bg-sky-50 text-sky-700 ring-sky-200/70" },
  { icon: Code2, title: "Coding Assessments", desc: "LeetCode-style Monaco editor graded inside isolated Piston & Judge0 sandboxes.", tone: "bg-indigo-50 text-indigo-700 ring-indigo-200/70" },
  { icon: ClipboardCheck, title: "Multi-Format Assignments", desc: "Submit videos, PDF/DOCX notes, or multi-language code assignments with live feedback.", tone: "bg-amber-50 text-amber-700 ring-amber-200/70" },
  { icon: TrendingUp, title: "Learning Progress", desc: "Visual dashboards tracking modules, attendance, assignment grades, and skill growth.", tone: "bg-teal-50 text-teal-700 ring-teal-200/70" },
  { icon: Award, title: "Verifiable Certificates", desc: "Unique ID and QR-verifiable completion certificates issued automatically on completion.", tone: "bg-rose-50 text-rose-700 ring-rose-200/70" },
]

const HOW_IT_WORKS = [
  { step: "01", title: "Create an account", desc: "Sign up and choose whether you want to start as a Learner or Mentor." },
  { step: "02", title: "Verify or discover", desc: "Mentors verify each skill they teach. Learners browse published courses and roadmaps." },
  { step: "03", title: "Connect & book", desc: "Request one-way mentorship or propose a mutual skill exchange." },
  { step: "04", title: "Learn live & build", desc: "Attend live classes, chat, share resources, and complete hands-on assignments." },
  { step: "05", title: "Track & certify", desc: "Monitor your progress, earn completion certificates, and review your mentor." },
]

const SAMPLE_TESTIMONIALS = [
  {
    name: "Sample Learner Persona",
    role: "UI/UX & Java Exchange",
    initials: "SL",
    quote: "Swapping my Figma prototyping sessions for structured Java OOP mentorship helped me build real projects without paying expensive fees.",
  },
  {
    name: "Sample Mentor Persona",
    role: "Verified Python Mentor",
    initials: "SM",
    quote: "Per-skill verification and structured module roadmaps make it easy to guide motivated learners and track every submission in one place.",
  },
  {
    name: "Sample Student Persona",
    role: "Web Development Track",
    initials: "SS",
    quote: "Having live video classes, shared notes, and sandboxed coding assessments inside a single workspace kept my learning consistent.",
  },
]

const Landing = () => {
  const { user, loading } = useAuth()
  const [mobileMenu, setMobileMenu] = useState(false)
  const [overview, setOverview] = useState({ stats: null })

  useEffect(() => {
    api
      .get("/public/overview")
      .then(({ data }) => {
        setOverview({ stats: data.stats || null })
      })
      .catch(() => {})
  }, [])

  if (!loading && user) return <Navigate to={getRoleHome(user.role)} replace />

  return (
    <div className="min-h-screen bg-paper text-ink" id="home">
      {/* ── Navigation Bar ── */}
      <nav className="sticky top-0 z-40 glass-bar border-b border-deep/8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <Link to="/" className="flex items-center gap-2.5 group">
            <span className="w-9 h-9 rounded-xl bg-deep text-paper flex items-center justify-center shadow-sm group-hover:scale-105 transition-transform">
              <ArrowLeftRight className="w-4.5 h-4.5 text-coral" />
            </span>
            <span className="font-display text-2xl text-deep tracking-tight font-semibold">
              Skill<span className="text-coral">Swap</span>
            </span>
          </Link>

          <div className="hidden lg:flex items-center gap-8 font-body text-sm font-medium text-ink/75">
            <a href="#home" className="hover:text-coral transition-colors">Home</a>
            <a href="#about" className="hover:text-coral transition-colors">Learning Models</a>
            <a href="#how-it-works" className="hover:text-coral transition-colors">How It Works</a>
            <a href="#features" className="hover:text-coral transition-colors">Features</a>
            <a href="#contact" className="hover:text-coral transition-colors">Contact</a>
          </div>

          <div className="hidden sm:flex items-center gap-2.5">
            <Link
              to="/login"
              className="font-body text-sm font-semibold text-deep hover:text-coral px-4 py-2 rounded-xl hover:bg-deep/5 transition-colors"
            >
              Login
            </Link>
            <Link
              to="/signup"
              className="font-body text-sm font-semibold px-5 py-2.5 rounded-xl bg-deep text-paper hover:bg-deep-light transition-all shadow-sm hover:shadow-md"
            >
              Get Started
            </Link>
          </div>

          <button
            type="button"
            className="lg:hidden p-2 rounded-xl text-ink hover:bg-paper-dim transition-colors"
            onClick={() => setMobileMenu((m) => !m)}
            aria-label="Toggle menu"
          >
            {mobileMenu ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        {mobileMenu && (
          <div className="lg:hidden border-t border-paper-dim bg-white/95 backdrop-blur px-6 py-5 space-y-3 font-body text-sm shadow-lg animate-scale-in">
            {[
              ["#home", "Home"],
              ["#about", "Learning Models"],
              ["#how-it-works", "How It Works"],
              ["#features", "Features"],
              ["#contact", "Contact"],
            ].map(([href, label]) => (
              <a
                key={href}
                href={href}
                onClick={() => setMobileMenu(false)}
                className="block py-1.5 font-medium text-ink hover:text-coral transition-colors"
              >
                {label}
              </a>
            ))}
            <div className="pt-3 border-t border-paper-dim flex gap-3">
              <Link to="/login" className="flex-1 text-center py-2.5 rounded-xl border border-paper-dim font-semibold text-deep">
                Login
              </Link>
              <Link to="/signup" className="flex-1 text-center py-2.5 rounded-xl bg-deep text-paper font-semibold">
                Get Started
              </Link>
            </div>
          </div>
        )}
      </nav>

      {/* ── Hero Section ── */}
      <header className="relative overflow-hidden border-b border-paper-dim hero-mesh">
        <div className="absolute inset-0 dot-grid opacity-35 pointer-events-none" aria-hidden="true" />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 pt-14 pb-20 lg:pt-20 lg:pb-24">
          <div className="grid lg:grid-cols-12 gap-12 items-center">
            {/* Left Copy */}
            <div className="lg:col-span-7 text-center lg:text-left animate-fade-up">
              <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/90 border border-deep/10 shadow-xs font-mono text-[11px] uppercase tracking-wider text-deep mb-6">
                <Sparkles className="w-3.5 h-3.5 text-coral" />
                Peer Learning & Verified Mentorship Ecosystem
              </span>

              <h1 className="font-display text-4xl sm:text-5xl lg:text-[62px] text-ink leading-[1.06] tracking-tight font-semibold mb-6">
                Learn Something New.
                <br />
                <span className="text-coral italic font-medium">Share What You Know.</span>
              </h1>

              <p className="font-body text-base sm:text-lg text-moss max-w-xl mx-auto lg:mx-0 mb-8 leading-relaxed">
                Connect with verified mentors, swap skills 1-for-1, attend Zoom-style live classes,
                and sharpen your craft with sandboxed multi-language coding assignments.
              </p>

              <div className="flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-3.5 mb-8">
                <Link
                  to="/courses"
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-2xl bg-coral text-white font-body text-sm font-semibold hover:bg-coral-dim transition-all shadow-coral hover:-translate-y-0.5"
                >
                  Browse Courses <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  to="/signup?role=mentor"
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-2xl bg-deep text-paper font-body text-sm font-semibold hover:bg-deep-light transition-all shadow-sm hover:-translate-y-0.5"
                >
                  <GraduationCap className="w-4 h-4 text-coral" /> Become a Mentor
                </Link>
              </div>

              <div className="flex flex-wrap items-center justify-center lg:justify-start gap-x-6 gap-y-2 text-xs font-body text-moss">
                <span className="inline-flex items-center gap-1.5"><CheckCircle2 className="w-4 h-4 text-emerald-600" /> Zero paid tutoring fees</span>
                <span className="inline-flex items-center gap-1.5"><CheckCircle2 className="w-4 h-4 text-emerald-600" /> C · C++ · Java · Python · JS</span>
                <span className="inline-flex items-center gap-1.5"><CheckCircle2 className="w-4 h-4 text-emerald-600" /> QR-verified certificates</span>
              </div>
            </div>

            {/* Right Interactive Product Showcase */}
            <div className="lg:col-span-5 relative pb-10 sm:pb-8 animate-fade-up" style={{ animationDelay: "120ms" }}>
              <div className="relative rounded-3xl bg-[#0D1616] border border-white/15 shadow-2xl overflow-hidden text-paper">
                {/* Mock Window Chrome */}
                <div className="flex items-center justify-between px-4 py-3 bg-[#121F1F] border-b border-white/10">
                  <div className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-red-400/90" />
                    <span className="w-2.5 h-2.5 rounded-full bg-amber-400/90" />
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-400/90" />
                  </div>
                  <span className="inline-flex items-center gap-1.5 font-mono text-[10px] text-paper/65">
                    <Terminal className="w-3 h-3 text-coral" /> skillswap-ide · Python 3
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 font-mono text-[10px] font-semibold">
                    Live
                  </span>
                </div>

                {/* Mock Code Editor */}
                <div className="p-5 font-mono text-[12px] leading-relaxed text-paper/90 space-y-1">
                  <p><span className="text-sky-300">import</span> sys</p>
                  <p className="text-paper/40"># Sum of all even integers from stdin</p>
                  <p>
                    <span className="text-purple-300">nums</span> = [<span className="text-amber-300">int</span>(x) <span className="text-sky-300">for</span> x <span className="text-sky-300">in</span> sys.stdin.read().split()]
                  </p>
                  <p>
                    <span className="text-emerald-300">print</span>(<span className="text-amber-300">sum</span>(x <span className="text-sky-300">for</span> x <span className="text-sky-300">in</span> nums <span className="text-sky-300">if</span> x % <span className="text-coral">2</span> == <span className="text-coral">0</span>))
                  </p>
                </div>

                {/* Mock Judge Console */}
                <div className="mx-4 mb-5 p-3.5 rounded-2xl bg-black/40 border border-emerald-500/25 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 font-mono text-xs font-bold text-emerald-400">
                      <CheckCircle2 className="w-4 h-4" /> Accepted · 5/5 passed
                    </span>
                    <span className="font-mono text-[10px] text-paper/50 uppercase">Piston Sandbox</span>
                  </div>
                  <div className="flex gap-1.5 flex-wrap">
                    {["Case 1", "Case 2", "Hidden 1", "Hidden 2", "Hidden 3"].map((c) => (
                      <span key={c} className="px-2 py-0.5 rounded-md bg-emerald-500/15 text-emerald-300 font-mono text-[10px]">
                        ✓ {c}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              {/* Floating Live Class Pill */}
              <div className="hidden sm:flex items-center gap-3 absolute -bottom-3 left-4 bg-white border border-paper-dim rounded-2xl px-4 py-2.5 shadow-premium animate-float">
                <span className="w-9 h-9 rounded-xl bg-coral text-white flex items-center justify-center shrink-0">
                  <Play className="w-4 h-4 fill-current" />
                </span>
                <div>
                  <p className="font-body text-xs font-bold text-ink">1:1 Live Class Started</p>
                  <p className="font-mono text-[10px] text-moss">WebRTC HD · Chat · Whiteboard</p>
                </div>
              </div>

              {/* Floating Verified Skill Badge */}
              <div className="hidden sm:flex items-center gap-2.5 absolute -top-5 -right-4 bg-white border border-emerald-200 rounded-2xl px-3.5 py-2.5 shadow-premium">
                <ShieldCheck className="w-5 h-5 text-emerald-600 shrink-0" />
                <div>
                  <p className="font-body text-[11px] font-bold text-ink leading-tight">Verified Mentor</p>
                  <p className="font-mono text-[9px] text-emerald-700 uppercase">Skill Approved</p>
                </div>
              </div>
            </div>
          </div>

          {/* Live Platform Stats (only rendered from real DB counts) */}
          {overview.stats && (
            <div className="mt-20 max-w-5xl mx-auto grid grid-cols-2 md:grid-cols-4 gap-4">
              {[
                { label: "Active Learners", value: overview.stats.totalLearners },
                { label: "Mentors", value: overview.stats.totalMentors },
                { label: "Published Courses", value: overview.stats.totalCourses },
                { label: "Verified Skills", value: overview.stats.totalVerifiedSkills },
              ].map((s) => (
                <div key={s.label} className="bg-white/95 border border-paper-dim rounded-2xl p-5 text-center shadow-xs card-lift">
                  <p className="font-display text-3xl sm:text-4xl text-deep font-semibold tabular-nums">{s.value}</p>
                  <p className="font-mono text-[11px] uppercase tracking-wider text-moss mt-1.5">{s.label}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </header>

      {/* ── Learning Models ── */}
      <section id="about" className="max-w-7xl mx-auto px-4 sm:px-6 py-24">
        <div className="text-center max-w-2xl mx-auto mb-14">
          <p className="font-mono text-xs uppercase tracking-[0.2em] text-coral font-semibold mb-2.5">Two Ways to Grow</p>
          <h2 className="font-display text-3xl sm:text-4xl text-ink font-semibold mb-3">Built for Exchange & Mentorship</h2>
          <p className="font-body text-sm sm:text-base text-moss leading-relaxed">
            Skill Swap isn't a paid tutoring marketplace — every connection centers on peer learning and genuine knowledge sharing.
          </p>
        </div>
        <div className="grid md:grid-cols-2 gap-7">
          <div className="relative overflow-hidden bg-white border border-paper-dim rounded-3xl p-8 sm:p-9 shadow-premium card-lift">
            <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-coral to-amber-400" />
            <div className="w-13 h-13 rounded-2xl bg-coral/10 text-coral ring-1 ring-coral/20 flex items-center justify-center mb-6">
              <ArrowLeftRight className="w-6 h-6" />
            </div>
            <h3 className="font-display text-2xl text-ink font-semibold mb-2.5">Mutual Skill Exchange</h3>
            <p className="font-body text-sm text-moss leading-relaxed mb-5">
              Two people teach and learn from each other. For example, Person A teaches Java to Person B,
              while Person B teaches UI/UX Design to Person A. Both act as mentors and learners.
            </p>
            <ul className="space-y-2.5 text-sm font-body text-ink/85">
              <li className="flex items-center gap-2.5"><CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" /> Offer a skill you know when requesting a course</li>
              <li className="flex items-center gap-2.5"><CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" /> No money changes hands — pure value exchange</li>
            </ul>
          </div>

          <div className="relative overflow-hidden bg-white border border-paper-dim rounded-3xl p-8 sm:p-9 shadow-premium card-lift">
            <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-deep to-teal-500" />
            <div className="w-13 h-13 rounded-2xl bg-deep/10 text-deep ring-1 ring-deep/15 flex items-center justify-center mb-6">
              <GraduationCap className="w-6 h-6" />
            </div>
            <h3 className="font-display text-2xl text-ink font-semibold mb-2.5">One-Way Mentorship</h3>
            <p className="font-body text-sm text-moss leading-relaxed mb-5">
              A verified mentor teaches a structured skill roadmap directly to a learner — no return skill required.
              Perfect when you're just getting started on a new craft.
            </p>
            <ul className="space-y-2.5 text-sm font-body text-ink/85">
              <li className="flex items-center gap-2.5"><CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" /> Learn directly from verified mentors</li>
              <li className="flex items-center gap-2.5"><CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" /> Full live classes, assignments, and certification</li>
            </ul>
          </div>
        </div>
      </section>

      {/* ── How It Works ── */}
      <section id="how-it-works" className="deep-mesh text-paper py-24 relative overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 relative z-10">
          <div className="text-center max-w-2xl mx-auto mb-14">
            <p className="font-mono text-xs uppercase tracking-[0.2em] text-coral font-semibold mb-2.5">Simple Journey</p>
            <h2 className="font-display text-3xl sm:text-4xl text-white font-semibold">How Skill Swap Works</h2>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-5">
            {HOW_IT_WORKS.map((item) => (
              <div
                key={item.step}
                className="bg-white/[0.06] backdrop-blur-sm border border-white/12 rounded-2xl p-6 hover:bg-white/[0.1] hover:border-coral/40 transition-all"
              >
                <span className="inline-flex items-center justify-center w-9 h-9 rounded-xl bg-coral/20 border border-coral/40 font-mono text-xs text-coral font-bold mb-4">
                  {item.step}
                </span>
                <h3 className="font-display text-lg text-white font-medium mb-2">{item.title}</h3>
                <p className="font-body text-xs text-paper/75 leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Platform Features ── */}
      <section id="features" className="max-w-7xl mx-auto px-4 sm:px-6 py-24">
        <div className="text-center max-w-2xl mx-auto mb-14">
          <p className="font-mono text-xs uppercase tracking-[0.2em] text-coral font-semibold mb-2.5">All-in-One Workspace</p>
          <h2 className="font-display text-3xl sm:text-4xl text-ink font-semibold mb-3">Everything Needed to Learn & Teach</h2>
          <p className="font-body text-sm sm:text-base text-moss">
            Designed so mentors and learners never have to juggle five disconnected tools.
          </p>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {PLATFORM_FEATURES.map((f) => {
            const Icon = f.icon
            return (
              <div
                key={f.title}
                className="bg-white border border-paper-dim rounded-2xl p-6 card-lift hover:border-deep/20"
              >
                <div className={`w-11 h-11 rounded-xl ring-1 flex items-center justify-center mb-4 ${f.tone}`}>
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="font-display text-base font-semibold text-ink mb-2">{f.title}</h3>
                <p className="font-body text-xs text-moss leading-relaxed">{f.desc}</p>
              </div>
            )
          })}
        </div>
      </section>

      {/* ── Sample Testimonials (Explicitly Marked as Sample Content) ── */}
      <section className="bg-white border-y border-paper-dim py-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <span className="inline-block font-mono text-[10px] uppercase tracking-wider px-3 py-1 rounded-full bg-amber-50 text-amber-700 border border-amber-200 mb-3">
              Sample Content — Preview Examples
            </span>
            <h2 className="font-display text-3xl sm:text-4xl text-ink font-semibold">Example Learning Journeys</h2>
          </div>
          <div className="grid md:grid-cols-3 gap-6">
            {SAMPLE_TESTIMONIALS.map((t) => (
              <div key={t.name} className="bg-paper/70 border border-paper-dim rounded-3xl p-7 card-lift flex flex-col">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex gap-1 text-amber-500">
                    {[1, 2, 3, 4, 5].map((n) => <Star key={n} className="w-4 h-4 fill-current" />)}
                  </div>
                  <Quote className="w-5 h-5 text-deep/15" />
                </div>
                <p className="font-body text-sm text-ink/90 leading-relaxed mb-6 flex-1">"{t.quote}"</p>
                <div className="flex items-center gap-3 pt-4 border-t border-paper-dim">
                  <span className="w-9 h-9 rounded-full bg-deep text-paper flex items-center justify-center font-mono text-xs font-bold shrink-0">
                    {t.initials}
                  </span>
                  <div>
                    <p className="font-display text-sm font-semibold text-ink">{t.name}</p>
                    <p className="font-mono text-[10px] text-moss uppercase tracking-wide">{t.role}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Bottom CTA Band ── */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-20">
        <div className="deep-mesh rounded-3xl px-6 sm:px-12 py-14 text-center text-paper shadow-2xl relative overflow-hidden">
          <p className="font-mono text-xs uppercase tracking-[0.2em] text-coral font-semibold mb-3">Ready to Begin?</p>
          <h2 className="font-display text-3xl sm:text-4xl text-white font-semibold max-w-2xl mx-auto mb-4">
            Start Teaching What You Love or Mastering Something New Today
          </h2>
          <p className="font-body text-sm sm:text-base text-paper/75 max-w-xl mx-auto mb-8">
            Create your free account in seconds and switch seamlessly between Learner and Mentor hubs anytime.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3.5">
            <Link
              to="/signup"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-2xl bg-coral hover:bg-coral-dim text-white font-body text-sm font-semibold shadow-coral transition-all hover:-translate-y-0.5"
            >
              Create Free Account <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              to="/login"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-2xl bg-white/10 hover:bg-white/18 border border-white/20 text-white font-body text-sm font-semibold transition-all"
            >
              Sign In
            </Link>
          </div>
        </div>
      </section>

      {/* ── Footer ── */}
      <footer id="contact" className="bg-deep text-paper/80 border-t border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-14 grid sm:grid-cols-2 lg:grid-cols-4 gap-8">
          <div>
            <p className="font-display text-2xl text-white font-semibold mb-3">
              Skill<span className="text-coral">Swap</span>
            </p>
            <p className="font-body text-xs text-paper/70 leading-relaxed max-w-xs">
              A peer-to-peer skill exchange, verified mentorship, and structured learning ecosystem.
            </p>
          </div>
          <div>
            <p className="font-mono text-[11px] uppercase tracking-wider text-white mb-3">Platform</p>
            <ul className="space-y-2 font-body text-sm">
              <li><a href="#about" className="hover:text-coral transition-colors">Learning Models</a></li>
              <li><a href="#features" className="hover:text-coral transition-colors">Platform Features</a></li>
              <li><Link to="/signup?role=mentor" className="hover:text-coral transition-colors">Become a Mentor</Link></li>
            </ul>
          </div>
          <div>
            <p className="font-mono text-[11px] uppercase tracking-wider text-white mb-3">Support & Legal</p>
            <ul className="space-y-2 font-body text-sm">
              <li><a href="#how-it-works" className="hover:text-coral transition-colors">Help & How It Works</a></li>
              <li><a href="#contact" className="hover:text-coral transition-colors">Privacy Policy</a></li>
              <li><a href="#contact" className="hover:text-coral transition-colors">Terms and Conditions</a></li>
            </ul>
          </div>
          <div>
            <p className="font-mono text-[11px] uppercase tracking-wider text-white mb-3">Contact</p>
            <p className="font-body text-sm text-paper/80">support@skillswap.local</p>
            <p className="font-body text-xs text-paper/50 mt-3">© {new Date().getFullYear()} Skill Swap. All rights reserved.</p>
          </div>
        </div>
      </footer>
    </div>
  )
}

export default Landing
