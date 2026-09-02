import jwt from "jsonwebtoken"

// Creates a signed JWT containing the user's ID.
// Frontend will store this and send it back on every request that needs login info.
const generateToken = (userId) => {
  return jwt.sign({ id: userId }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || "7d",
  })
}

export default generateToken