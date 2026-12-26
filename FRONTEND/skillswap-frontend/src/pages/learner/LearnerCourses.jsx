import { useEffect, useState } from "react"
import { Link, useSearchParams } from "react-router-dom"
import { Search, Star, Users, Layers, Clock } from "lucide-react"
import api from "../../api/axios.js"
import VerifiedBadge from "../../components/ui/VerifiedBadge.jsx"
import { useToast } from "../../components/ui/ToastProvider.jsx"

const CATEGORIES = ["", "Programming", "Web Development", "AI & Machine Learning", "Design", "Communication", "Data Science", "Cloud & DevOps"]

const LearnerCourses = () => {
  const [searchParams, setSearchParams] = useSearchParams()
  const toast = useToast()
  const [q, setQ] = useState(searchParams.get("q") || "")
  const [category, setCategory] = useState("")
  const [level, setLevel] = useState("")
  const [learningModel, setLearningModel] = useState("")
  const [sort, setSort] = useState("newest")
  const [courses, setCourses] = useState([])
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 })
  const [loading, setLoading] = useState(true)

  const fetchCourses = async (page = 1) => {
    setLoading(true)
    try {
      const params = new URLSearchParams({ sort, page: String(page), limit: "12" })
      if (q.trim()) params.set("q", q.trim())
      if (category) params.set("category", category)
      if (level) params.set("level", level)
      if (learningModel) params.set("learningModel", learningModel)
      const browseRes = await api.get(`/courses/browse?${params.toString()}`)
      setCourses(browseRes.data.courses || [])
      setPagination(browseRes.data.pagination || { page: 1, totalPages: 1, total: 0 })
    } catch {
      toast.error("Could not load courses")
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    setQ(searchParams.get("q") || "")
  }, [searchParams])

  useEffect(() => {
    fetchCourses(1)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [category, level, learningModel, sort])

  const handleSearch = (e) => {
    e.preventDefault()
    setSearchParams(q.trim() ? { q: q.trim() } : {})
    fetchCourses(1)
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl text-ink">Available Courses</h1>
        <p className="font-body text-sm text-moss mt-1">
          Published courses from admin-verified mentors. Supports Mutual Skill Exchange &amp; One-Way Mentorship.
        </p>
      </div>

      <form onSubmit={handleSearch} className="bg-white border border-paper-dim rounded-2xl p-4 flex flex-col lg:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-moss/60 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search by course, skill, or mentor…"
            className="w-full pl-9 pr-4 py-2.5 rounded-xl bg-paper border border-paper-dim text-sm font-body focus:outline-none focus:border-coral"
          />
        </div>
        <select value={category} onChange={(e) => setCategory(e.target.value)} className="px-3 py-2.5 rounded-xl bg-paper border border-paper-dim text-sm font-body">
          {CATEGORIES.map((c) => <option key={c || "all"} value={c}>{c || "All Categories"}</option>)}
        </select>
        <select value={level} onChange={(e) => setLevel(e.target.value)} className="px-3 py-2.5 rounded-xl bg-paper border border-paper-dim text-sm font-body">
          <option value="">All Levels</option>
          <option value="beginner">Beginner</option>
          <option value="intermediate">Intermediate</option>
          <option value="advanced">Advanced</option>
        </select>
        <select value={learningModel} onChange={(e) => setLearningModel(e.target.value)} className="px-3 py-2.5 rounded-xl bg-paper border border-paper-dim text-sm font-body">
          <option value="">Any Model</option>
          <option value="one_way">One-Way Mentorship</option>
          <option value="mutual">Mutual Exchange</option>
        </select>
        <select value={sort} onChange={(e) => setSort(e.target.value)} className="px-3 py-2.5 rounded-xl bg-paper border border-paper-dim text-sm font-body">
          <option value="newest">Newest</option>
          <option value="popular">Most Popular</option>
          <option value="rating">Highest Rated</option>
        </select>
        <button type="submit" className="px-5 py-2.5 rounded-xl bg-deep text-paper text-sm font-body font-medium hover:bg-deep-light transition-colors">
          Search
        </button>
      </form>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-80 bg-white border border-paper-dim rounded-2xl animate-pulse" />
          ))}
        </div>
      ) : courses.length === 0 ? (
        <div className="bg-white border border-paper-dim rounded-2xl p-12 text-center">
          <p className="font-display text-xl text-ink mb-2">No courses match your filters</p>
          <p className="font-body text-sm text-moss">Try clearing filters or searching for another skill.</p>
        </div>
      ) : (
        <>
          <p className="font-mono text-xs text-moss">{pagination.total} course{pagination.total === 1 ? "" : "s"} found</p>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {courses.map((course) => (
              <article key={course._id} className="bg-white border border-paper-dim rounded-2xl overflow-hidden flex flex-col hover:border-coral/40 hover:shadow-md transition-all">
                <div className="relative h-40 bg-deep overflow-hidden">
                  {course.thumbnail ? (
                    <img src={course.thumbnail} alt="" className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-deep to-deep-light">
                      <span className="font-display text-3xl text-paper/25">{course.category?.[0] || "S"}</span>
                    </div>
                  )}
                  <span className="absolute bottom-3 left-3 px-2.5 py-0.5 rounded-full bg-white/90 text-deep font-mono text-[10px] uppercase font-semibold">
                    {course.learningModel === "mutual" ? "Mutual Exchange" : course.learningModel === "one_way" ? "One-Way" : "Both Models"}
                  </span>
                </div>

                <div className="p-5 flex-1 flex flex-col">
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="font-mono text-[10px] uppercase text-coral font-semibold">{course.category}</span>
                    <span className="font-mono text-[10px] uppercase text-moss">{course.level}</span>
                  </div>
                  <h3 className="font-display text-lg text-ink leading-snug line-clamp-2">{course.title}</h3>
                  <p className="font-body text-xs text-moss mt-1.5 line-clamp-2">{course.shortDescription || course.description}</p>

                  <div className="flex items-center gap-2 mt-4 pt-3 border-t border-paper-dim">
                    {course.mentor?.avatar ? (
                      <img src={course.mentor.avatar} alt="" className="w-7 h-7 rounded-full object-cover" />
                    ) : (
                      <div className="w-7 h-7 rounded-full bg-deep text-paper text-xs flex items-center justify-center font-semibold">
                        {(course.mentor?.fullName || course.mentor?.username || "?")[0].toUpperCase()}
                      </div>
                    )}
                    <span className="font-body text-xs text-ink truncate flex-1">{course.mentor?.fullName || course.mentor?.username}</span>
                    <VerifiedBadge compact label="Verified Mentor" />
                  </div>

                  <div className="flex items-center justify-between text-[11px] font-mono text-moss mt-3">
                    <span className="flex items-center gap-1"><Users className="w-3.5 h-3.5" /> {course.enrolledCount || 0}</span>
                    <span className="flex items-center gap-1"><Layers className="w-3.5 h-3.5" /> {course.modules?.length || 0} mod</span>
                    <span className="flex items-center gap-1"><Clock className="w-3.5 h-3.5" /> {course.durationWeeks || 4}w</span>
                    {course.ratingCount > 0 && (
                      <span className="flex items-center gap-1 text-amber-600"><Star className="w-3.5 h-3.5 fill-amber-400" /> {course.averageRating}</span>
                    )}
                  </div>

                  <Link
                    to={`/learner/courses/${course._id}`}
                    className="mt-4 w-full text-center py-2.5 rounded-xl bg-deep hover:bg-deep-light text-paper font-body text-sm font-medium transition-colors"
                  >
                    View Details
                  </Link>
                </div>
              </article>
            ))}
          </div>

          {pagination.totalPages > 1 && (
            <div className="flex items-center justify-center gap-2 pt-2">
              {Array.from({ length: pagination.totalPages }).map((_, i) => (
                <button
                  key={i}
                  onClick={() => fetchCourses(i + 1)}
                  className={`w-9 h-9 rounded-lg font-mono text-xs transition-colors ${
                    pagination.page === i + 1
                      ? "bg-coral text-white font-bold"
                      : "bg-white border border-paper-dim text-ink hover:bg-paper"
                  }`}
                >
                  {i + 1}
                </button>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  )
}

export default LearnerCourses
