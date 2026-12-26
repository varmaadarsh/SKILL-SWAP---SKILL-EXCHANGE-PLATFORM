import jwt from "jsonwebtoken"
import User from "../models/User.js"

// Protects routes - requires a valid Bearer JWT in the Authorization header
export const protect = async (req, res, next) => {
  if (req.headers.authorization && req.headers.authorization.startsWith("Bearer ")) {
    try {
      const token = req.headers.authorization.split(" ")[1]
      const decoded = jwt.verify(token, process.env.JWT_SECRET)
      const user = await User.findById(decoded.id)

      if (!user) {
        res.status(401)
        return next(new Error("User no longer exists"))
      }

      if ((decoded.tv ?? 0) !== (user.tokenVersion ?? 0)) {
        res.status(401)
        return next(new Error("Session has expired. Please log in again."))
      }

      if (user.accountStatus === "suspended") {
        res.status(403)
        return next(new Error("Your account has been suspended. Please contact support."))
      }

      req.user = user
      return next()
    } catch {
      res.status(401)
      return next(new Error("Not authorized, token invalid or expired"))
    }
  }

  res.status(401)
  next(new Error("Not authorized, no token provided"))
}

// Restricts access strictly by backend-authoritative user role(s)
export const requireRole = (...roles) => (req, res, next) => {
  if (!req.user) {
    res.status(401)
    return next(new Error("Not authorized"))
  }
  if (!roles.includes(req.user.role)) {
    res.status(403)
    return next(new Error("You do not have permission to access this resource"))
  }
  next()
}

// Attaches req.user when a valid Bearer token is present, without failing guests
export const optionalProtect = async (req, res, next) => {
  if (req.headers.authorization && req.headers.authorization.startsWith("Bearer ")) {
    try {
      const token = req.headers.authorization.split(" ")[1]
      const decoded = jwt.verify(token, process.env.JWT_SECRET)
      const user = await User.findById(decoded.id)
      if (user && (decoded.tv ?? 0) === (user.tokenVersion ?? 0) && user.accountStatus !== "suspended") {
        req.user = user
      }
    } catch {
      // Guest access continues silently
    }
  }
  next()
}
