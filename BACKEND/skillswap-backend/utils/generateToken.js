import jwt from "jsonwebtoken"

// Creates a signed JWT containing the user's ID and tokenVersion so password
// resets, password changes, or account suspensions immediately invalidate old tokens.
const generateToken = (userId, { tokenVersion = 0, rememberMe = true } = {}) => {
  const expiresIn = rememberMe ? (process.env.JWT_EXPIRES_IN || "7d") : "24h"
  return jwt.sign({ id: userId, tv: tokenVersion }, process.env.JWT_SECRET, {
    expiresIn,
  })
}

export default generateToken