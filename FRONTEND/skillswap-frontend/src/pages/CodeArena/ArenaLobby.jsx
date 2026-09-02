import { useEffect, useState } from "react"
import { Link, useNavigate } from "react-router-dom"
import DashboardShell from "../../components/DashboardShell.jsx"
import { Button, Banner } from "../../components/FormField.jsx"
import EmptyState from "../../components/EmptyState.jsx"
import api from "../../api/axios.js"

// Lobby for Code Arena - a standalone module, separate from the mentor/
// learner booking flow. Anyone signed in can spin up a room or join an open
// one; there's no mentor/learner distinction inside an Arena room, everyone's
// a peer.
const ArenaLobby = () => {
  const navigate = useNavigate()
  const [rooms, setRooms] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const [showForm, setShowForm] = useState(false)
  const [creating, setCreating] = useState(false)
  const [joiningId, setJoiningId] = useState(null)
  const [form, setForm] = useState({ title: "", description: "", maxParticipants: 4 })

  const fetchRooms = async () => {
    setLoading(true)
    try {
      const { data } = await api.get("/code-arena")
      setRooms(data.rooms)
    } catch (err) {
      setError(err.response?.data?.message || "Could not load rooms")
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchRooms()
  }, [])

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value })

  const handleCreate = async (e) => {
    e.preventDefault()
    if (!form.title.trim()) return
    setCreating(true)
    setError("")
    try {
      const { data } = await api.post("/code-arena", form)
      navigate(`/code-arena/${data.room._id}`)
    } catch (err) {
      setError(err.response?.data?.message || "Could not create room")
    } finally {
      setCreating(false)
    }
  }

  const handleJoin = async (roomId) => {
    setJoiningId(roomId)
    setError("")
    try {
      await api.put(`/code-arena/${roomId}/join`)
      navigate(`/code-arena/${roomId}`)
    } catch (err) {
      setError(err.response?.data?.message || "Could not join room")
    } finally {
      setJoiningId(null)
    }
  }

  return (
    <DashboardShell>
      <div className="flex items-center justify-between mb-2">
        <div>
          <h1 className="font-display text-3xl text-ink mb-1">Code Arena</h1>
          <p className="font-body text-moss">
            Jump into a room and code live with others — shared editor, video, and a Run
            Code button everyone sees the result of.
          </p>
        </div>
        <Button variant="dark" className="w-auto px-5 shrink-0" onClick={() => setShowForm((s) => !s)}>
          {showForm ? "Cancel" : "+ New Room"}
        </Button>
      </div>

      {error && <Banner type="error">{error}</Banner>}

      {showForm && (
        <form onSubmit={handleCreate} className="bg-white border border-paper-dim rounded-2xl p-6 my-6 grid sm:grid-cols-2 gap-4">
          <input
            name="title"
            value={form.title}
            onChange={handleChange}
            placeholder="Room title — e.g. Two Sum walkthrough"
            required
            className="px-4 py-2.5 rounded-lg border border-paper-dim bg-white font-body text-ink placeholder:text-moss/50 focus:outline-none focus:ring-2 focus:ring-coral/40 focus:border-coral"
          />
          <select
            name="maxParticipants"
            value={form.maxParticipants}
            onChange={handleChange}
            className="px-4 py-2.5 rounded-lg border border-paper-dim bg-white font-body text-ink"
          >
            {[2, 3, 4, 5, 6].map((n) => (
              <option key={n} value={n}>
                Up to {n} people
              </option>
            ))}
          </select>
          <textarea
            name="description"
            value={form.description}
            onChange={handleChange}
            placeholder="What are you working on? (optional)"
            rows={3}
            className="sm:col-span-2 px-4 py-2.5 rounded-lg border border-paper-dim bg-white font-body text-ink placeholder:text-moss/50 focus:outline-none focus:ring-2 focus:ring-coral/40 focus:border-coral resize-none"
          />
          <div className="sm:col-span-2">
            <Button type="submit" className="w-auto px-6" disabled={creating}>
              {creating ? "Creating…" : "Create & Enter Room"}
            </Button>
          </div>
        </form>
      )}

      <div className="mt-6">
        {loading ? (
          <p className="font-body text-moss">Loading rooms…</p>
        ) : rooms.length === 0 ? (
          <EmptyState
            icon="🧑‍💻"
            title="No open rooms right now"
            description="Start one — anyone signed in can join once it's up."
          />
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {rooms.map((room) => (
              <div key={room._id} className="bg-white border border-paper-dim rounded-2xl p-5 flex flex-col">
                <p className="font-display text-lg text-ink mb-1">{room.title}</p>
                <p className="font-mono text-[11px] text-moss mb-3">
                  {room.participantCount}/{room.maxParticipants} in room · by {room.createdBy?.username}
                </p>
                {room.description && (
                  <p className="font-body text-sm text-moss mb-4 line-clamp-3">{room.description}</p>
                )}
                <Button
                  variant="primary"
                  className="w-auto px-5 mt-auto"
                  disabled={joiningId === room._id || room.participantCount >= room.maxParticipants}
                  onClick={() => handleJoin(room._id)}
                >
                  {room.participantCount >= room.maxParticipants
                    ? "Full"
                    : joiningId === room._id
                    ? "Joining…"
                    : "Join Room"}
                </Button>
              </div>
            ))}
          </div>
        )}
      </div>
    </DashboardShell>
  )
}

export default ArenaLobby
