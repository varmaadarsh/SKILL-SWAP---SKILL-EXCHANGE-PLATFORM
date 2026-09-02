import { useState } from "react"
import { useAuth } from "../context/AuthContext.jsx"
import DashboardShell from "../components/DashboardShell.jsx"
import FormField, { Button, Banner } from "../components/FormField.jsx"
import api from "../api/axios.js"

// Small reusable display row for the view mode
const ProfileField = ({ label, value, italic = "Not set" }) => (
  <div className="mb-5">
    <p className="font-mono text-xs uppercase tracking-wide text-moss mb-1">{label}</p>
    <p className="font-body text-ink whitespace-pre-line">
      {value || <span className="text-moss/60 italic">{italic}</span>}
    </p>
  </div>
)

const Profile = () => {
  const { user, setUser } = useAuth()
  const [editing, setEditing] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")
  const [success, setSuccess] = useState("")

  const [form, setForm] = useState({
    username: user?.username || "",
    bio: user?.bio || "",
    location: user?.location || "",
    timezone: user?.timezone || "",
    avatar: user?.avatar || "",
    experience: user?.experience || "",
    achievements: user?.achievements || "",
    skillsAttained: user?.skillsAttained || "",
  })

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value })
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError("")
    setSuccess("")
    setLoading(true)
    try {
      const { data } = await api.put("/users/me", form)
      setUser(data.user)
      setSuccess("Profile updated successfully")
      setEditing(false)
    } catch (err) {
      setError(err.response?.data?.message || "Could not update profile")
    } finally {
      setLoading(false)
    }
  }

  const handleCancel = () => {
    setForm({
      username: user?.username || "",
      bio: user?.bio || "",
      location: user?.location || "",
      timezone: user?.timezone || "",
      avatar: user?.avatar || "",
      experience: user?.experience || "",
      achievements: user?.achievements || "",
      skillsAttained: user?.skillsAttained || "",
    })
    setError("")
    setEditing(false)
  }

  const textareaCls =
    "w-full px-4 py-2.5 rounded-lg border border-paper-dim bg-white font-body text-ink " +
    "placeholder:text-moss/50 focus:outline-none focus:ring-2 focus:ring-coral/40 " +
    "focus:border-coral transition-colors resize-none"

  return (
    <DashboardShell>
      <div className="max-w-2xl">
        <h1 className="font-display text-3xl text-ink mb-1">Your Profile</h1>
        <p className="font-body text-moss mb-8">
          This is what other SkillSwap members will see about you.
        </p>

        {success && <Banner type="success">{success}</Banner>}
        {error && <Banner type="error">{error}</Banner>}

        <div className="bg-white border border-paper-dim rounded-2xl p-8">
          {/* ── Avatar + name header ── */}
          <div className="flex items-center gap-4 mb-8">
            {(editing ? form.avatar : user?.avatar) ? (
              <img
                src={editing ? form.avatar : user?.avatar}
                alt=""
                referrerPolicy="no-referrer"
                className="w-16 h-16 rounded-full object-cover border border-paper-dim"
              />
            ) : (
              <div className="w-16 h-16 rounded-full bg-deep text-paper flex items-center justify-center font-display text-2xl shrink-0">
                {user?.username?.[0]?.toUpperCase() || "?"}
              </div>
            )}
            <div>
              <p className="font-display text-xl text-ink">{user?.username}</p>
              <p className="font-body text-sm text-moss">{user?.email}</p>
              <p className="font-mono text-xs text-emerald-700 mt-1">
                {user?.isVerified ? "✓ Verified" : "Not verified"}
              </p>
            </div>
          </div>

          {/* ── View Mode ── */}
          {!editing ? (
            <div>
              <ProfileField label="Bio" value={user?.bio} italic="No bio added yet" />
              <ProfileField label="Location" value={user?.location} />
              <ProfileField label="Timezone" value={user?.timezone} />
              <ProfileField label="Experience" value={user?.experience} italic="No experience added yet" />
              <ProfileField label="Achievements" value={user?.achievements} italic="No achievements added yet" />
              <ProfileField label="Skills Attained" value={user?.skillsAttained} italic="No skills listed yet" />
              <Button variant="dark" onClick={() => setEditing(true)} className="w-auto px-6 mt-1">
                Edit Profile
              </Button>
            </div>
          ) : (
            /* ── Edit Mode ── */
            <form onSubmit={handleSubmit}>
              <FormField
                label="Username"
                id="username"
                value={form.username}
                onChange={handleChange}
                required
              />

              {/* Profile Picture URL */}
              <div className="mb-5">
                <label htmlFor="avatar" className="block font-body text-sm font-medium text-ink mb-1.5">
                  Profile Picture URL
                </label>
                <input
                  id="avatar"
                  name="avatar"
                  type="url"
                  value={form.avatar}
                  onChange={handleChange}
                  placeholder="https://example.com/your-photo.jpg"
                  className="w-full px-4 py-2.5 rounded-lg border border-paper-dim bg-white font-body text-ink
                             placeholder:text-moss/50 focus:outline-none focus:ring-2 focus:ring-coral/40
                             focus:border-coral transition-colors"
                />
                {form.avatar && (
                  <div className="mt-2 flex items-center gap-3">
                    <img
                      src={form.avatar}
                      alt="Preview"
                      className="w-10 h-10 rounded-full object-cover border border-paper-dim"
                      onError={(e) => { e.currentTarget.style.display = "none" }}
                    />
                    <span className="font-body text-xs text-moss">Preview</span>
                  </div>
                )}
              </div>

              {/* Bio */}
              <div className="mb-5">
                <label htmlFor="bio" className="block font-body text-sm font-medium text-ink mb-1.5">
                  Bio
                </label>
                <textarea
                  id="bio"
                  name="bio"
                  rows={3}
                  maxLength={280}
                  value={form.bio}
                  onChange={handleChange}
                  placeholder="Tell people a bit about yourself and what you're into"
                  className={textareaCls}
                />
                <p className="font-mono text-xs text-moss/70 mt-1">{form.bio.length}/280</p>
              </div>

              <FormField
                label="Location"
                id="location"
                value={form.location}
                onChange={handleChange}
                placeholder="e.g. Ludhiana, India"
              />

              <FormField
                label="Timezone"
                id="timezone"
                value={form.timezone}
                onChange={handleChange}
                placeholder="e.g. IST (UTC+5:30)"
              />

              {/* Experience */}
              <div className="mb-5">
                <label htmlFor="experience" className="block font-body text-sm font-medium text-ink mb-1.5">
                  Experience
                </label>
                <textarea
                  id="experience"
                  name="experience"
                  rows={3}
                  maxLength={500}
                  value={form.experience}
                  onChange={handleChange}
                  placeholder="Describe your professional or learning experience"
                  className={textareaCls}
                />
                <p className="font-mono text-xs text-moss/70 mt-1">{form.experience.length}/500</p>
              </div>

              {/* Achievements */}
              <div className="mb-5">
                <label htmlFor="achievements" className="block font-body text-sm font-medium text-ink mb-1.5">
                  Achievements
                </label>
                <textarea
                  id="achievements"
                  name="achievements"
                  rows={3}
                  maxLength={500}
                  value={form.achievements}
                  onChange={handleChange}
                  placeholder="Certifications, awards, projects you're proud of…"
                  className={textareaCls}
                />
                <p className="font-mono text-xs text-moss/70 mt-1">{form.achievements.length}/500</p>
              </div>

              {/* Skills Attained */}
              <div className="mb-6">
                <label htmlFor="skillsAttained" className="block font-body text-sm font-medium text-ink mb-1.5">
                  Skills Attained
                </label>
                <textarea
                  id="skillsAttained"
                  name="skillsAttained"
                  rows={2}
                  maxLength={500}
                  value={form.skillsAttained}
                  onChange={handleChange}
                  placeholder="e.g. Python, Public Speaking, Figma, React…"
                  className={textareaCls}
                />
                <p className="font-mono text-xs text-moss/70 mt-1">{form.skillsAttained.length}/500</p>
              </div>

              <div className="flex gap-3">
                <Button type="submit" variant="primary" className="w-auto px-6" disabled={loading}>
                  {loading ? "Saving..." : "Save Changes"}
                </Button>
                <Button type="button" variant="outline" className="w-auto px-6" onClick={handleCancel}>
                  Cancel
                </Button>
              </div>
            </form>
          )}
        </div>
      </div>
    </DashboardShell>
  )
}

export default Profile
