import { useEffect, useState } from "react"
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, PieChart, Pie, Cell, CartesianGrid,
} from "recharts"
import { Award, BookOpen, CheckCircle2, ClipboardCheck, TrendingUp } from "lucide-react"
import api from "../../api/axios.js"
import StatCard from "../../components/ui/StatCard.jsx"

const COLORS = ["#0B3D3D", "#FF6B4A", "#5B7B76", "#CBD5E1"]

const LearnerProgress = () => {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api.get("/analytics/learner")
      .then((res) => setData(res.data))
      .finally(() => setLoading(false))
  }, [])

  if (loading) return <div className="h-72 bg-white border border-paper-dim rounded-2xl animate-pulse" />
  const s = data?.summary || {}
  const attData = (data?.attendanceChart || []).filter((x) => x.value > 0)

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl text-ink">My Learning Progress</h1>
        <p className="font-body text-sm text-moss mt-1">Real-time metrics across your enrollments, attendance, and assignments.</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Enrolled Courses" value={s.totalEnrolled ?? 0} sub={`${s.completedCourses ?? 0} completed`} icon={BookOpen} accent="deep" />
        <StatCard label="Overall Progress" value={`${s.avgProgress ?? 0}%`} icon={TrendingUp} accent="coral" />
        <StatCard label="Classes Attended" value={s.classesAttended ?? 0} sub={`${s.classesMissed ?? 0} missed`} icon={CheckCircle2} accent="emerald" />
        <StatCard label="Avg Score" value={s.avgScore !== null && s.avgScore !== undefined ? `${s.avgScore}%` : "—"} sub={`${s.assignmentsSubmitted ?? 0} submitted`} icon={ClipboardCheck} accent="sky" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-paper-dim rounded-2xl p-6">
          <h2 className="font-display text-lg text-ink mb-4">Course Completion (%)</h2>
          {(data?.courseBreakdown || []).length === 0 ? (
            <p className="font-body text-sm text-moss py-16 text-center">Enroll in a course to see completion progress.</p>
          ) : (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.courseBreakdown}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E7EDE4" />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: "#5B7B76" }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: "#5B7B76" }} />
                  <Tooltip />
                  <Bar dataKey="progress" fill="#0B3D3D" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="bg-white border border-paper-dim rounded-2xl p-6">
          <h2 className="font-display text-lg text-ink mb-4">Assignment Scores (%)</h2>
          {(data?.scoreChart || []).length === 0 ? (
            <p className="font-body text-sm text-moss py-16 text-center">Graded assignment scores will appear here.</p>
          ) : (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.scoreChart}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E7EDE4" />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: "#5B7B76" }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: "#5B7B76" }} />
                  <Tooltip />
                  <Bar dataKey="score" fill="#FF6B4A" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="bg-white border border-paper-dim rounded-2xl p-6">
          <h2 className="font-display text-lg text-ink mb-4">Attendance Breakdown</h2>
          {attData.length === 0 ? (
            <p className="font-body text-sm text-moss py-16 text-center">Attendance records appear after your first live class.</p>
          ) : (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={attData} dataKey="value" nameKey="name" outerRadius={90} label>
                    {attData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="bg-deep text-paper rounded-2xl p-6 flex flex-col justify-center">
          <Award className="w-10 h-10 text-coral mb-3" />
          <h2 className="font-display text-2xl text-white">Achievements</h2>
          <p className="font-body text-sm text-paper/80 mt-2">
            You&apos;ve earned <strong className="text-white">{s.certificatesCount ?? 0}</strong> completion certificate{s.certificatesCount === 1 ? "" : "s"}, completed <strong className="text-white">{s.completedCourses ?? 0}</strong> course{s.completedCourses === 1 ? "" : "s"}, and attended <strong className="text-white">{s.classesAttended ?? 0}</strong> live session{s.classesAttended === 1 ? "" : "s"}.
          </p>
        </div>
      </div>
    </div>
  )
}

export default LearnerProgress
