import { useEffect, useState } from "react"
import { Link } from "react-router-dom"
import {
  ResponsiveContainer, BarChart, Bar, LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid,
} from "recharts"
import { Users, ShieldCheck, Clock, BookOpen, GraduationCap, Flag, Award, ArrowRight } from "lucide-react"
import api from "../../api/axios.js"
import StatCard from "../../components/ui/StatCard.jsx"
import StatusBadge from "../../components/ui/StatusBadge.jsx"

const AdminOverview = () => {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api.get("/admin/overview")
      .then((res) => setData(res.data))
      .finally(() => setLoading(false))
  }, [])

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="h-28 bg-white border border-paper-dim rounded-2xl animate-pulse" />
          ))}
        </div>
      </div>
    )
  }

  const st = data?.stats || {}
  const charts = data?.charts || {}

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl text-ink">Admin Overview</h1>
          <p className="font-body text-sm text-moss mt-1">Live platform statistics, verification queues, and moderation activity.</p>
        </div>
        <Link to="/admin/verifications" className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-coral text-white text-sm font-semibold hover:bg-coral-dim shrink-0">
          <ShieldCheck className="w-4 h-4" /> Review Queue ({st.pendingVerifications ?? 0})
        </Link>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Total Users" value={st.totalUsers ?? 0} sub={`${st.totalLearners ?? 0} learners · ${st.totalMentors ?? 0} mentors`} icon={Users} accent="deep" />
        <StatCard label="Pending Verifications" value={st.pendingVerifications ?? 0} icon={Clock} accent="amber" />
        <StatCard label="Approved Skills" value={st.approvedSkills ?? 0} icon={ShieldCheck} accent="emerald" />
        <StatCard label="Open Reports" value={st.openReports ?? 0} icon={Flag} accent="red" />
        <StatCard label="Total Courses" value={st.totalCourses ?? 0} sub={`${st.publishedCourses ?? 0} published`} icon={BookOpen} accent="deep" />
        <StatCard label="Total Enrollments" value={st.totalEnrollments ?? 0} icon={GraduationCap} accent="sky" />
        <StatCard label="Completed Courses" value={st.completedEnrollments ?? 0} icon={Award} accent="emerald" />
        <StatCard label="Assignment Submissions" value={st.totalSubmissions ?? 0} icon={ShieldCheck} accent="coral" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-paper-dim rounded-2xl p-6">
          <h2 className="font-display text-lg text-ink mb-4">User Registrations (6 Months)</h2>
          {(charts.registrations || []).length === 0 ? (
            <p className="font-body text-sm text-moss py-16 text-center">No data yet.</p>
          ) : (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={charts.registrations}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E7EDE4" />
                  <XAxis dataKey="label" tick={{ fontSize: 11, fill: "#5B7B76" }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "#5B7B76" }} />
                  <Tooltip />
                  <Line type="monotone" dataKey="count" stroke="#0B3D3D" strokeWidth={2.5} dot={{ r: 4 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="bg-white border border-paper-dim rounded-2xl p-6">
          <h2 className="font-display text-lg text-ink mb-4">Skill Verification Breakdown</h2>
          {(charts.skillVerification || []).length === 0 ? (
            <p className="font-body text-sm text-moss py-16 text-center">No verification submissions yet.</p>
          ) : (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={charts.skillVerification}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E7EDE4" />
                  <XAxis dataKey="status" tick={{ fontSize: 11, fill: "#5B7B76" }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "#5B7B76" }} />
                  <Tooltip />
                  <Bar dataKey="count" fill="#FF6B4A" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-paper-dim rounded-2xl p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-lg text-ink">Recent Users</h2>
            <Link to="/admin/users" className="text-xs font-medium text-coral hover:underline inline-flex items-center gap-1">Manage <ArrowRight className="w-3.5 h-3.5" /></Link>
          </div>
          <div className="space-y-2.5">
            {(data?.recentUsers || []).map((u) => (
              <div key={u._id} className="flex items-center justify-between gap-3 p-3 rounded-xl bg-paper/50">
                <div className="min-w-0">
                  <p className="font-body text-sm font-medium text-ink truncate">{u.fullName || u.username}</p>
                  <p className="font-mono text-[11px] text-moss truncate">{u.email} · {u.role}</p>
                </div>
                <StatusBadge status={u.accountStatus || "active"} />
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white border border-paper-dim rounded-2xl p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-lg text-ink">Recent Reports</h2>
            <Link to="/admin/reports" className="text-xs font-medium text-coral hover:underline inline-flex items-center gap-1">View all <ArrowRight className="w-3.5 h-3.5" /></Link>
          </div>
          {(data?.recentReports || []).length === 0 ? (
            <p className="font-body text-sm text-moss py-8 text-center">No reports submitted.</p>
          ) : (
            <div className="space-y-2.5">
              {data.recentReports.map((r) => (
                <div key={r._id} className="flex items-center justify-between gap-3 p-3 rounded-xl bg-paper/50">
                  <div className="min-w-0">
                    <p className="font-body text-sm font-medium text-ink truncate">{r.reason}</p>
                    <p className="font-mono text-[11px] text-moss truncate">By {r.reporter?.fullName || r.reporter?.username}</p>
                  </div>
                  <StatusBadge status={r.status} />
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default AdminOverview
