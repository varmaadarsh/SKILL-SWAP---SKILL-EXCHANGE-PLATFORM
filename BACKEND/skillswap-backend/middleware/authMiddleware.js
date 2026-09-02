import jwt from "jsonwebtoken"
import User from "../models/User.js"

// Protects routes - requires a valid Bearer JWT in the Authorization header
export const protect = async (req, res, next) => {
  let token

  if (req.headers.authorization && req.headers.authorization.startsWith("Bearer ")) {
    try {
      token = req.headers.authorization.split(" ")[1]
      const decoded = jwt.verify(token, process.env.JWT_SECRET)
      req.user = await User.findById(decoded.id)

      if (!req.user) {
        res.status(401)
        throw new Error("User no longer exists")
      }

      return next()
    } catch (error) {
      res.status(401)
      return next(new Error("Not authorized, token invalid or expired"))
    }
  }

  res.status(401)
  next(new Error("Not authorized, no token provided"))
}
