import { useEffect, useState } from "react"
import { Link } from "react-router-dom"
import { Video, Calendar, ExternalLink } from "lucide-react"
import api from "../../api/axios.js"
import StatusBadge from "../../components/ui/StatusBadge.jsx"

const TABS = [
  { id: "upcoming", label: "Upcoming" },
  { id: "ongoing", label: "Ongoing" },
  { id: "completed", label: "Completed" },
  { id: "missed", label: "Missed" },
]

const LearnerClasses = () => {
  const [tab, setTab] = useState("upcoming")
  const [classes, setClasses] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    setLoading(true)
    api.get(`/learning/classes?role=learner&status=${tab}`)
      .then(({ data }) => setClasses(data.classes || []))
      .finally(() => setLoading(false))
  }, [tab])

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl text-ink">Scheduled Live Classes</h1>
        <p className="font-body text-sm text-moss mt-1">Join live WebRTC sessions with video, audio, screen share, and chat.</p>
      </div>

      <div className="flex flex-wrap gap-2">
        {TABS.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`px-4 py-2 rounded-xl font-body text-sm font-medium transition-colors ${
              tab === t.id ? "bg-deep text-paper" : "bg-white border border-paper-dim text-moss hover:text-ink"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="space-y-3">{[1, 2].map((i) => <div key={i} className="h-24 bg-white border border-paper-dim rounded-2xl animate-pulse" />)}</div>
      ) : classes.length === 0 ? (
        <div className="bg-white border border-paper-dim rounded-2xl p-12 text-center">
          <Video className="w-10 h-10 text-moss/40 mx-auto mb-3" />
          <p className="font-body text-sm text-moss">No {tab} classes right now.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {classes.map((cls) => (
            <div key={cls._id} className="bg-white border border-paper-dim rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="font-display text-lg text-ink">{cls.title}</h3>
                  <StatusBadge status={cls.status} />
                  {cls.status === "ongoing" && (
                    <span className="inline-flex items-center gap-1 text-[11px] font-mono text-emerald-600">
                      <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" /> Live
                    </span>
                  )}
                </div>
                <p className="font-body text-xs text-moss">
                  {cls.course?.title} · Mentor: {cls.mentor?.fullName || cls.mentor?.username}
                </p>
                <p className="font-mono text-xs text-deep flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-coral" />
                  {new Date(cls.scheduledDate).toLocaleDateString()} at {cls.startTime} ({cls.durationMinutes} min)
                </p>
                {cls.notes && <p className="font-body text-xs text-moss bg-paper rounded-lg px-3 py-1.5 mt-2">Notes: {cls.notes}</p>}
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {(tab === "upcoming" || tab === "ongoing") && (
                  <Link
                    to={`/session/class/${cls._id}`}
                    className={`px-4 py-2 rounded-xl text-xs font-semibold text-white ${
                      tab === "ongoing" ? "bg-coral hover:bg-coral-dim" : "bg-deep hover:bg-deep-light"
                    }`}
                  >
                    {tab === "ongoing" ? "Join Class Now" : "Enter Classroom"}
                  </Link>
                )}
                {cls.recordingUrl && (
                  <a href={cls.recordingUrl} target="_blank" rel="noreferrer" className="px-3.5 py-2 rounded-xl border border-paper-dim text-xs font-medium text-ink hover:bg-paper inline-flex items-center gap-1">
                    Recording <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

export default LearnerClasses
