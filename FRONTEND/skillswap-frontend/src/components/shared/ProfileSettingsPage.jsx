import { useState } from "react"
import api from "../../api/axios.js"
import { useAuth } from "../../context/AuthContext.jsx"
import { useToast } from "../ui/ToastProvider.jsx"
import { Button, Banner } from "../FormField.jsx"

const ProfileSettingsPage = () => {
  const { user, setUser, login } = useAuth()
  const toast = useToast()

  const [form, setForm] = useState({
    fullName: user?.fullName || user?.username || "",
    username: user?.username || "",
    avatar: user?.avatar || "",
    bio: user?.bio || "",
    location: user?.location || "",
    timezone: user?.timezone || "",
    education: user?.education || "",
    experience: user?.experience || "",
    achievements: user?.achievements || "",
    teachingInterests: user?.teachingInterests || "",
    skillsAttained: user?.skillsAttained || "",
    knownSkills: (user?.knownSkills || []).join(", "),
    wantedSkillNames: (user?.wantedSkillNames || []).join(", "),
    learningInterests: (user?.learningInterests || []).join(", "),
    notificationPrefs: {
      email: user?.notificationPrefs?.email !== false,
      bookings: user?.notificationPrefs?.bookings !== false,
      classes: user?.notificationPrefs?.classes !== false,
      assignments: user?.notificationPrefs?.assignments !== false,
      chat: user?.notificationPrefs?.chat !== false,
      announcements: user?.notificationPrefs?.announcements !== false,
    },
  })
  const [saving, setSaving] = useState(false)
  const [pwForm, setPwForm] = useState({ currentPassword: "", newPassword: "", confirmPassword: "" })
  const [pwSaving, setPwSaving] = useState(false)
  const [pwMsg, setPwMsg] = useState(null)

  const handleSave = async (e) => {
    e.preventDefault()
    setSaving(true)
    try {
      const toList = (str) => str.split(",").map((s) => s.trim()).filter(Boolean)
      const { data } = await api.put("/users/me", {
        ...form,
        knownSkills: toList(form.knownSkills),
        wantedSkillNames: toList(form.wantedSkillNames),
        learningInterests: toList(form.learningInterests),
      })
      setUser(data.user)
      toast.success("Profile & settings saved")
    } catch (err) {
      toast.error(err.response?.data?.message || "Could not update profile")
    } finally {
      setSaving(false)
    }
  }

  const handlePasswordChange = async (e) => {
    e.preventDefault()
    setPwMsg(null)
    if (pwForm.newPassword.length < 8) {
      setPwMsg({ type: "error", text: "New password must be at least 8 characters" })
      return
    }
    if (pwForm.newPassword !== pwForm.confirmPassword) {
      setPwMsg({ type: "error", text: "Passwords do not match" })
      return
    }
    setPwSaving(true)
    try {
      const { data } = await api.put("/auth/change-password", {
        currentPassword: pwForm.currentPassword,
        newPassword: pwForm.newPassword,
      })
      if (data.token) login(data.token, data.user)
      setPwForm({ currentPassword: "", newPassword: "", confirmPassword: "" })
      setPwMsg({ type: "success", text: "Password updated successfully. Old sessions were revoked." })
    } catch (err) {
      setPwMsg({ type: "error", text: err.response?.data?.message || "Could not change password" })
    } finally {
      setPwSaving(false)
    }
  }

  const inputCls = "w-full px-4 py-2.5 rounded-xl border border-paper-dim bg-white font-body text-sm text-ink focus:outline-none focus:border-coral"

  return (
    <div className="max-w-3xl space-y-8">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl text-ink">Profile & Settings</h1>
        <p className="font-body text-sm text-moss">Manage your public profile, skills, preferences, and account security.</p>
      </div>

      <form onSubmit={handleSave} className="bg-white border border-paper-dim rounded-2xl p-6 space-y-5">
        <div className="flex items-center gap-4 pb-5 border-b border-paper-dim">
          {form.avatar ? (
            <img src={form.avatar} alt="" referrerPolicy="no-referrer" className="w-16 h-16 rounded-full object-cover border border-paper-dim" />
          ) : (
            <div className="w-16 h-16 rounded-full bg-deep text-paper flex items-center justify-center font-display text-2xl">
              {(form.fullName || form.username || "?")[0].toUpperCase()}
            </div>
          )}
          <div>
            <p className="font-display text-xl text-ink">{form.fullName || form.username}</p>
            <p className="font-body text-xs text-moss">{user?.email} · <span className="uppercase font-mono">{user?.role}</span></p>
          </div>
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-ink mb-1">Full Name</label>
            <input value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} className={inputCls} />
          </div>
          <div>
            <label className="block text-xs font-semibold text-ink mb-1">Username</label>
            <input value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} className={inputCls} />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-ink mb-1">Profile Photo URL</label>
            <input type="url" value={form.avatar} onChange={(e) => setForm({ ...form, avatar: e.target.value })} placeholder="https://…" className={inputCls} />
          </div>
          <div>
            <label className="block text-xs font-semibold text-ink mb-1">Location</label>
            <input value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} placeholder="City, Country" className={inputCls} />
          </div>
          <div>
            <label className="block text-xs font-semibold text-ink mb-1">Timezone</label>
            <input value={form.timezone} onChange={(e) => setForm({ ...form, timezone: e.target.value })} placeholder="e.g. IST (UTC+5:30)" className={inputCls} />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-ink mb-1">Bio / Introduction</label>
          <textarea rows={3} maxLength={280} value={form.bio} onChange={(e) => setForm({ ...form, bio: e.target.value })} className={inputCls} />
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-ink mb-1">Education</label>
            <textarea rows={2} value={form.education} onChange={(e) => setForm({ ...form, education: e.target.value })} className={inputCls} />
          </div>
          <div>
            <label className="block text-xs font-semibold text-ink mb-1">Experience</label>
            <textarea rows={2} value={form.experience} onChange={(e) => setForm({ ...form, experience: e.target.value })} className={inputCls} />
          </div>
          <div>
            <label className="block text-xs font-semibold text-ink mb-1">Achievements</label>
            <textarea rows={2} value={form.achievements} onChange={(e) => setForm({ ...form, achievements: e.target.value })} className={inputCls} />
          </div>
          <div>
            <label className="block text-xs font-semibold text-ink mb-1">Teaching Interests</label>
            <textarea rows={2} value={form.teachingInterests} onChange={(e) => setForm({ ...form, teachingInterests: e.target.value })} className={inputCls} />
          </div>
        </div>

        <div className="grid sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-ink mb-1">Skills You Know (comma separated)</label>
            <input value={form.knownSkills} onChange={(e) => setForm({ ...form, knownSkills: e.target.value })} placeholder="Java, Figma" className={inputCls} />
          </div>
          <div>
            <label className="block text-xs font-semibold text-ink mb-1">Skills to Learn (comma separated)</label>
            <input value={form.wantedSkillNames} onChange={(e) => setForm({ ...form, wantedSkillNames: e.target.value })} placeholder="Python, React" className={inputCls} />
          </div>
          <div>
            <label className="block text-xs font-semibold text-ink mb-1">Learning Interests</label>
            <input value={form.learningInterests} onChange={(e) => setForm({ ...form, learningInterests: e.target.value })} placeholder="AI, Design" className={inputCls} />
          </div>
        </div>

        <div className="pt-4 border-t border-paper-dim">
          <p className="font-mono text-xs uppercase tracking-wider text-moss mb-3">Notification Preferences</p>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {[
              ["email", "Email notifications"],
              ["bookings", "Booking updates"],
              ["classes", "Live class reminders"],
              ["assignments", "Assignments & grading"],
              ["chat", "Chat messages"],
              ["announcements", "Platform announcements"],
            ].map(([key, label]) => (
              <label key={key} className="flex items-center gap-2 text-xs font-body text-ink cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.notificationPrefs[key]}
                  onChange={(e) =>
                    setForm((f) => ({
                      ...f,
                      notificationPrefs: { ...f.notificationPrefs, [key]: e.target.checked },
                    }))
                  }
                  className="accent-coral"
                />
                {label}
              </label>
            ))}
          </div>
        </div>

        <Button type="submit" disabled={saving} className="w-auto px-8">
          {saving ? "Saving…" : "Save Changes"}
        </Button>
      </form>

      {/* Password Change */}
      <form onSubmit={handlePasswordChange} className="bg-white border border-paper-dim rounded-2xl p-6 space-y-4">
        <h2 className="font-display text-xl text-ink">Change Password</h2>
        {pwMsg && <Banner type={pwMsg.type}>{pwMsg.text}</Banner>}
        <div className="grid sm:grid-cols-3 gap-4">
          <input
            type="password"
            placeholder="Current password"
            value={pwForm.currentPassword}
            onChange={(e) => setPwForm({ ...pwForm, currentPassword: e.target.value })}
            className={inputCls}
          />
          <input
            type="password"
            placeholder="New password (8+ chars)"
            value={pwForm.newPassword}
            onChange={(e) => setPwForm({ ...pwForm, newPassword: e.target.value })}
            required
            className={inputCls}
          />
          <input
            type="password"
            placeholder="Confirm new password"
            value={pwForm.confirmPassword}
            onChange={(e) => setPwForm({ ...pwForm, confirmPassword: e.target.value })}
            required
            className={inputCls}
          />
        </div>
        <Button type="submit" variant="dark" disabled={pwSaving} className="w-auto px-6">
          {pwSaving ? "Updating…" : "Update Password"}
        </Button>
      </form>
    </div>
  )
}

export default ProfileSettingsPage
