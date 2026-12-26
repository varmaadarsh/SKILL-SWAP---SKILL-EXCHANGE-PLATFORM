import { useEffect, useState } from "react"
import { Link } from "react-router-dom"
import { PlusCircle, Edit, Users, Trash2, Globe, EyeOff } from "lucide-react"
import api from "../../api/axios.js"
import StatusBadge from "../../components/ui/StatusBadge.jsx"
import ConfirmDialog from "../../components/ui/ConfirmDialog.jsx"
import { useToast } from "../../components/ui/ToastProvider.jsx"

const TABS = ["all", "draft", "published", "unpublished", "suspended"]

const MentorCourses = () => {
  const toast = useToast()
  const [tab, setTab] = useState("all")
  const [courses, setCourses] = useState([])
  const [loading, setLoading] = useState(true)
  const [deleteTarget, setDeleteTarget] = useState(null)

  const load = () => {
    setLoading(true)
    api.get(`/courses/mine?status=${tab}`)
      .then(({ data }) => setCourses(data.courses || []))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab])

  const togglePublish = async (course) => {
    const next = course.status === "published" ? "unpublished" : "published"
    try {
      await api.put(`/courses/${course._id}`, { status: next })
      toast.success(next === "published" ? "Course published live!" : "Course unpublished")
      load()
    } catch (err) {
      toast.error(err.response?.data?.message || "Could not update course status")
    }
  }

  const handleDelete = async () => {
    if (!deleteTarget) return
    try {
      const { data } = await api.delete(`/courses/${deleteTarget._id}`)
      toast.success(data.message || "Course deleted")
      setDeleteTarget(null)
      load()
    } catch (err) {
      toast.error(err.response?.data?.message || "Could not delete course")
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl text-ink">My Courses</h1>
          <p className="font-body text-sm text-moss mt-1">Manage your drafts, published courses, and learner enrollments.</p>
        </div>
        <Link to="/mentor/courses/new" className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-coral text-white text-sm font-semibold hover:bg-coral-dim">
          <PlusCircle className="w-4 h-4" /> New Course
        </Link>
      </div>

      <div className="flex flex-wrap gap-2">
        {TABS.map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`px-4 py-2 rounded-xl text-xs font-body font-medium capitalize transition-colors ${
              tab === t ? "bg-deep text-paper" : "bg-white border border-paper-dim text-moss hover:text-ink"
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">{[1, 2].map((i) => <div key={i} className="h-44 bg-white border border-paper-dim rounded-2xl animate-pulse" />)}</div>
      ) : courses.length === 0 ? (
        <div className="bg-white border border-paper-dim rounded-2xl p-12 text-center">
          <p className="font-body text-sm text-moss mb-4">No courses found in this tab.</p>
          <Link to="/mentor/courses/new" className="px-4 py-2 rounded-xl bg-coral text-white text-sm font-semibold">Create Your First Course</Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {courses.map((c) => (
            <div key={c._id} className="bg-white border border-paper-dim rounded-2xl p-5 flex flex-col gap-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="font-mono text-[10px] uppercase text-coral">{c.category} · {c.level}</span>
                  <h3 className="font-display text-xl text-ink mt-0.5">{c.title}</h3>
                  <p className="font-body text-xs text-moss mt-0.5">Skill: {c.skill?.title || "—"} · v{c.version || 1}</p>
                </div>
                <StatusBadge status={c.status} />
              </div>

              <div className="flex flex-wrap items-center gap-4 text-xs font-mono text-moss">
                <span className="flex items-center gap-1"><Users className="w-3.5 h-3.5" /> {c.enrolledCount || 0} learners</span>
                <span>{c.modules?.length || 0} modules</span>
                {c.ratingCount > 0 && <span>★ {c.averageRating} ({c.ratingCount})</span>}
              </div>

              <div className="mt-auto pt-3 border-t border-paper-dim flex flex-wrap gap-2">
                <Link to={`/mentor/courses/${c._id}/edit`} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-paper border border-paper-dim text-xs font-medium text-ink hover:border-coral">
                  <Edit className="w-3.5 h-3.5" /> Edit
                </Link>
                {c.status !== "suspended" && (
                  <button onClick={() => togglePublish(c)} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-deep text-paper text-xs font-semibold hover:bg-deep-light">
                    {c.status === "published" ? <><EyeOff className="w-3.5 h-3.5" /> Unpublish</> : <><Globe className="w-3.5 h-3.5" /> Publish</>}
                  </button>
                )}
                <button onClick={() => setDeleteTarget(c)} className="ml-auto p-1.5 rounded-lg text-red-500 hover:bg-red-50" aria-label="Delete course">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete or Archive Course?"
        message={`"${deleteTarget?.title}" will be deleted if empty, or archived to preserve enrolled learners.`}
        confirmLabel="Proceed"
        danger
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  )
}

export default MentorCourses
