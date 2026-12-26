import { useEffect, useState } from "react"
import { useSearchParams } from "react-router-dom"
import { Search, Ban, CheckCircle2 } from "lucide-react"
import api from "../../api/axios.js"
import StatusBadge from "../../components/ui/StatusBadge.jsx"
import ConfirmDialog from "../../components/ui/ConfirmDialog.jsx"
import { useToast } from "../../components/ui/ToastProvider.jsx"

const AdminUsers = () => {
  const [searchParams] = useSearchParams()
  const toast = useToast()
  const [q, setQ] = useState(searchParams.get("q") || "")
  const [role, setRole] = useState("")
  const [status, setStatus] = useState("")
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [target, setTarget] = useState(null)

  const load = () => {
    setLoading(true)
    const params = new URLSearchParams()
    if (q.trim()) params.set("q", q.trim())
    if (role) params.set("role", role)
    if (status) params.set("status", status)
    api.get(`/admin/users?${params.toString()}`)
      .then(({ data }) => setUsers(data.users || []))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [role, status])

  const handleToggleStatus = async () => {
    if (!target) return
    const nextStatus = target.accountStatus === "suspended" ? "active" : "suspended"
    try {
      await api.patch(`/admin/users/${target._id}/status`, {
        accountStatus: nextStatus,
        reason: nextStatus === "suspended" ? "Suspended by administrator" : "",
      })
      toast.success(`User ${nextStatus === "suspended" ? "suspended" : "reactivated"}`)
      setTarget(null)
      load()
    } catch (err) {
      toast.error(err.response?.data?.message || "Action failed")
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl text-ink">User Management</h1>
        <p className="font-body text-sm text-moss mt-1">Search learners, mentors, and admins; suspend or reactivate accounts (immediately revokes JWT sessions).</p>
      </div>

      <form onSubmit={(e) => { e.preventDefault(); load() }} className="bg-white border border-paper-dim rounded-2xl p-4 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-moss/60 absolute left-3 top-1/2 -translate-y-1/2" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by name or email…" className="w-full pl-9 pr-4 py-2 rounded-xl bg-paper border border-paper-dim text-sm" />
        </div>
        <select value={role} onChange={(e) => setRole(e.target.value)} className="px-3 py-2 rounded-xl bg-paper border border-paper-dim text-sm">
          <option value="">All Roles</option>
          <option value="learner">Learner</option>
          <option value="mentor">Mentor</option>
          <option value="admin">Admin</option>
        </select>
        <select value={status} onChange={(e) => setStatus(e.target.value)} className="px-3 py-2 rounded-xl bg-paper border border-paper-dim text-sm">
          <option value="">All Status</option>
          <option value="active">Active</option>
          <option value="suspended">Suspended</option>
        </select>
        <button type="submit" className="px-4 py-2 rounded-xl bg-deep text-paper text-sm font-medium">Search</button>
      </form>

      {loading ? (
        <div className="h-56 bg-white border border-paper-dim rounded-2xl animate-pulse" />
      ) : (
        <div className="bg-white border border-paper-dim rounded-2xl overflow-x-auto">
          <table className="w-full text-left font-body text-sm">
            <thead>
              <tr className="border-b border-paper-dim bg-paper/50 font-mono text-[11px] uppercase text-moss">
                <th className="px-5 py-3">User</th>
                <th className="px-5 py-3">Role</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3">Joined</th>
                <th className="px-5 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-paper-dim">
              {users.map((u) => (
                <tr key={u._id} className="hover:bg-paper/30">
                  <td className="px-5 py-3">
                    <p className="font-medium text-ink">{u.fullName || u.username}</p>
                    <p className="font-mono text-[11px] text-moss">{u.email}</p>
                  </td>
                  <td className="px-5 py-3 capitalize font-mono text-xs">{u.role}</td>
                  <td className="px-5 py-3"><StatusBadge status={u.accountStatus || "active"} /></td>
                  <td className="px-5 py-3 font-mono text-xs text-moss">{new Date(u.createdAt).toLocaleDateString()}</td>
                  <td className="px-5 py-3 text-right">
                    {u.role !== "admin" && (
                      <button
                        onClick={() => setTarget(u)}
                        className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold ${
                          u.accountStatus === "suspended"
                            ? "bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                            : "bg-red-50 text-red-600 hover:bg-red-100"
                        }`}
                      >
                        {u.accountStatus === "suspended" ? <><CheckCircle2 className="w-3.5 h-3.5" /> Reactivate</> : <><Ban className="w-3.5 h-3.5" /> Suspend</>}
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(target)}
        title={target?.accountStatus === "suspended" ? "Reactivate account?" : "Suspend account?"}
        message={`${target?.accountStatus === "suspended" ? "Restore access for" : "Immediately revoke sessions and suspend"} ${target?.email}?`}
        confirmLabel={target?.accountStatus === "suspended" ? "Reactivate" : "Suspend"}
        danger={target?.accountStatus !== "suspended"}
        onConfirm={handleToggleStatus}
        onCancel={() => setTarget(null)}
      />
    </div>
  )
}

export default AdminUsers
