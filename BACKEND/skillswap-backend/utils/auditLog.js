import AuditLog from "../models/AuditLog.js"

export async function logAudit({ actor, action, targetType, targetId = null, summary = "", meta = {}, req = null }) {
  try {
    if (!actor) return
    await AuditLog.create({
      actor,
      action,
      targetType,
      targetId,
      summary,
      meta,
      ip: req?.ip || req?.socket?.remoteAddress || "",
    })
  } catch (err) {
    console.error("Failed to write audit log:", err.message)
  }
}
