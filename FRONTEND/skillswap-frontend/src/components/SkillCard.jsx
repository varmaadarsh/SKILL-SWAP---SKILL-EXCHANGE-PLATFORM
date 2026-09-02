import { Link } from "react-router-dom"

const levelColor = {
  beginner: "bg-emerald-50 text-emerald-700 border-emerald-200",
  intermediate: "bg-amber-50 text-amber-700 border-amber-200",
  advanced: "bg-rose-50 text-rose-700 border-rose-200",
}

// --- Phase C: verification badge styles ---
const verificationColor = {
  unverified: "bg-paper-dim text-moss",
  pending: "bg-amber-50 text-amber-700",
  verified: "bg-emerald-50 text-emerald-700",
  rejected: "bg-coral/10 text-coral-dim",
}

const verificationLabel = {
  unverified: "Unverified",
  pending: "Pending review",
  verified: "✓ Verified",
  rejected: "Not verified",
}

const levelLabel = { beginner: "Beginner", intermediate: "Intermediate", advanced: "Advanced" }

// A single skill someone teaches, shown on the Explore Skills grid.
// mentor comes from the populated `user` field on the skill document.
// `onDelete` being present means this card is rendered in an "owner" context
// (e.g. MentorDashboard's My Skills tab) - that's also when we show the
// verification badge + "Get Verified" link, since it's not relevant to a
// learner browsing someone else's card.
const SkillCard = ({ skill, onDelete, onEdit }) => {
  const mentor = skill.user
  const isOwnerView = Boolean(onDelete || onEdit)
  const showVerification = isOwnerView && skill.type === "teach"
  const status = skill.verificationStatus || "unverified"

  return (
    <div className="bg-white border border-paper-dim rounded-2xl p-5 flex flex-col">
      <div className="flex items-start justify-between mb-3">
        <span
          className={`font-mono text-[11px] uppercase tracking-wide border rounded-full px-2.5 py-1 ${
            levelColor[skill.level] || levelColor.beginner
          }`}
        >
          {skill.level}
        </span>
        <div className="flex items-center gap-2.5">
          {onEdit && (
            <button
              onClick={() => onEdit(skill)}
              className="font-body text-xs font-medium text-coral hover:underline transition-colors"
            >
              Edit
            </button>
          )}
          {onDelete && (
            <button
              onClick={() => onDelete(skill._id)}
              className="font-body text-xs text-moss hover:text-coral-dim transition-colors"
            >
              Remove
            </button>
          )}
        </div>
      </div>

      {isOwnerView ? (
        <>
          <p className="font-display text-lg text-ink mb-1">{skill.title}</p>
          <p className="font-mono text-xs text-moss mb-3">{skill.category}</p>
        </>
      ) : (
        <Link to={`/skills/${skill._id}`} className="hover:opacity-80 transition-opacity">
          <p className="font-display text-lg text-ink mb-1">{skill.title}</p>
          <p className="font-mono text-xs text-moss mb-3">{skill.category}</p>
        </Link>
      )}

      {skill.description && (
        <p className="font-body text-sm text-moss mb-4 line-clamp-3">{skill.description}</p>
      )}

      {!isOwnerView && skill.type === "teach" && (
        <Link
          to={`/skills/${skill._id}`}
          className="font-body text-xs font-semibold text-coral hover:text-coral-dim mb-4 inline-block"
        >
          View details & enroll →
        </Link>
      )}

      {showVerification && (
        <div className="mb-4">
          <div className="flex items-center justify-between">
            <span
              className={`font-mono text-[11px] uppercase tracking-wide rounded-full px-2.5 py-1 ${
                verificationColor[status]
              }`}
            >
              {verificationLabel[status]}
            </span>
            {(status === "unverified" || status === "rejected") && (
              <Link
                to={`/skills/${skill._id}/verify`}
                className="font-body text-xs font-semibold text-coral hover:text-coral-dim"
              >
                Get Verified →
              </Link>
            )}
            {status === "pending" && (
              <Link
                to={`/skills/${skill._id}/verify`}
                className="font-body text-xs font-semibold text-moss hover:text-coral-dim"
              >
                View status →
              </Link>
            )}
            {status === "verified" && (
              <Link
                to={`/skills/${skill._id}/verify`}
                className="font-body text-xs font-semibold text-moss hover:text-coral-dim"
              >
                Details →
              </Link>
            )}
          </div>
          {status === "verified" && skill.verifiedLevel && skill.verifiedLevel !== skill.level && (
            <p className="font-body text-[11px] text-moss mt-1.5">
              Verified at {levelLabel[skill.verifiedLevel]} (claimed {levelLabel[skill.level]})
            </p>
          )}
        </div>
      )}

      {mentor && typeof mentor === "object" && (
        <Link
          to={`/mentors/${mentor._id || mentor.id}`}
          className="mt-auto flex items-center gap-2 pt-4 border-t border-paper-dim hover:opacity-80 transition-opacity"
        >
          {mentor.avatar ? (
            <img src={mentor.avatar} alt="" referrerPolicy="no-referrer" className="w-7 h-7 rounded-full object-cover" />
          ) : (
            <div className="w-7 h-7 rounded-full bg-deep text-paper flex items-center justify-center font-body text-[11px] font-semibold">
              {mentor.username?.[0]?.toUpperCase() || "?"}
            </div>
          )}
          <span className="font-body text-sm text-ink">{mentor.username}</span>
        </Link>
      )}
    </div>
  )
}

export default SkillCard
