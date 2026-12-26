import { useEffect, useState, useCallback } from "react"
import { Link } from "react-router-dom"
import { Search, BookOpen, Users, Clock, ArrowLeft } from "lucide-react"
import api from "../api/axios.js"
import VerifiedBadge from "../components/ui/VerifiedBadge.jsx"

const PublicCourses = () => {
  const [courses, setCourses] = useState([])
  const [loading, setLoading] = useState(true)
  const [q, setQ] = useState("")
  const [level, setLevel] = useState("")
  const [learningModel, setLearningModel] = useState("")
  const [sort, setSort] = useState("newest")

  const fetchCourses = useCallback(async () => {
    setLoading(true)
    try {
      const { data } = await api.get("/public/courses", {
        params: {
          q: q.trim() || undefined,
          level: level || undefined,
          learningModel: learningModel || undefined,
          sort,
        },
      })
      setCourses(data.courses || [])
    } catch {
      setCourses([])
    } finally {
      setLoading(false)
    }
  }, [q, level, learningModel, sort])

  useEffect(() => {
    fetchCourses()
  }, [fetchCourses])

  return (
    <div className="min-h-screen bg-paper">
      <nav className="sticky top-0 z-30 bg-paper/90 backdrop-blur border-b border-paper-dim">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <Link to="/" className="font-display text-2xl text-deep tracking-tight">
            Skill<span className="text-coral">Swap</span>
          </Link>
          <div className="flex items-center gap-3">
            <Link to="/login" className="font-body text-sm font-medium text-ink hover:text-coral px-3 py-2">Login</Link>
            <Link to="/signup" className="font-body text-sm font-semibold px-4 py-2 rounded-xl bg-deep text-paper hover:bg-deep-light">
              Sign Up
            </Link>
          </div>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
        <Link to="/" className="inline-flex items-center gap-1.5 text-sm font-body text-moss hover:text-coral mb-4">
          <ArrowLeft className="w-4 h-4" /> Back to Home
        </Link>
        <h1 className="font-display text-3xl sm:text-4xl text-ink mb-2">Explore Courses</h1>
        <p className="font-body text-sm text-moss mb-8">
          Published courses taught by mentors with verified skills. Choose one-way mentorship or mutual skill exchange.
        </p>

        <div className="bg-white border border-paper-dim rounded-2xl p-4 mb-8 grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-moss/60 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search courses, skills, mentors…"
              className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-paper-dim bg-paper/40 text-sm font-body focus:outline-none focus:border-coral"
            />
          </div>
          <select value={level} onChange={(e) => setLevel(e.target.value)} className="px-3 py-2.5 rounded-xl border border-paper-dim bg-white text-sm font-body">
            <option value="">All Levels</option>
            <option value="beginner">Beginner</option>
            <option value="intermediate">Intermediate</option>
            <option value="advanced">Advanced</option>
          </select>
          <select value={learningModel} onChange={(e) => setLearningModel(e.target.value)} className="px-3 py-2.5 rounded-xl border border-paper-dim bg-white text-sm font-body">
            <option value="">Any Learning Model</option>
            <option value="one_way">One-Way Mentorship</option>
            <option value="mutual">Mutual Skill Exchange</option>
          </select>
          <select value={sort} onChange={(e) => setSort(e.target.value)} className="px-3 py-2.5 rounded-xl border border-paper-dim bg-white text-sm font-body">
            <option value="newest">Newest</option>
            <option value="popular">Most Popular</option>
            <option value="rating">Highest Rated</option>
          </select>
        </div>

        {loading ? (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((i) => <div key={i} className="h-72 rounded-2xl bg-paper-dim/60 animate-pulse" />)}
          </div>
        ) : courses.length === 0 ? (
          <div className="bg-white border border-paper-dim rounded-2xl p-12 text-center">
            <BookOpen className="w-10 h-10 text-moss mx-auto mb-3" />
            <h2 className="font-display text-xl text-ink mb-2">No published courses match yet</h2>
            <p className="font-body text-sm text-moss">Try adjusting your filters or sign up to become a verified mentor.</p>
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {courses.map((course) => (
              <article key={course._id} className="bg-white border border-paper-dim rounded-2xl overflow-hidden flex flex-col hover:border-deep/30 hover:shadow-md transition-all">
                <div className="h-40 bg-gradient-to-br from-deep to-deep-light flex items-center justify-center overflow-hidden">
                  {course.thumbnail ? (
                    <img src={course.thumbnail} alt={course.title} className="w-full h-full object-cover" />
                  ) : (
                    <BookOpen className="w-10 h-10 text-paper/70" />
                  )}
                </div>
                <div className="p-5 flex-1 flex flex-col">
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="font-mono text-[10px] uppercase px-2.5 py-0.5 rounded-full bg-paper text-deep">{course.category}</span>
                    <span className="font-mono text-[10px] uppercase text-moss">{course.level}</span>
                  </div>
                  <h2 className="font-display text-lg text-ink mb-1">{course.title}</h2>
                  <p className="font-body text-xs text-moss line-clamp-2 mb-3">{course.shortDescription || course.description}</p>
                  <div className="flex items-center justify-between gap-2 mb-4">
                    <p className="font-body text-xs text-ink/80 truncate">Mentor: {course.mentor?.fullName || course.mentor?.username}</p>
                    <VerifiedBadge compact label="Verified Mentor" />
                  </div>
                  <div className="mt-auto pt-3 border-t border-paper-dim flex items-center justify-between text-xs font-mono text-moss mb-4">
                    <span className="inline-flex items-center gap-1"><Users className="w-3.5 h-3.5" /> {course.enrolledCount || 0} learners</span>
                    <span className="inline-flex items-center gap-1"><Clock className="w-3.5 h-3.5" /> {course.durationWeeks} weeks</span>
                  </div>
                  <Link to={`/courses/${course._id}`} className="block text-center py-2.5 rounded-xl bg-deep text-paper text-sm font-semibold hover:bg-deep-light">
                    View Details
                  </Link>
                </div>
              </article>
            ))}
          </div>
        )}
      </main>
    </div>
  )
}

export default PublicCourses
