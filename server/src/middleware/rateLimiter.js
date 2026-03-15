// src/middleware/rateLimiter.js
import rateLimit from "express-rate-limit";

const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // limit each IP
  message: "Too many requests from this IP, please try again later.",
  standardHeaders: true, // Return rate limit info in headers
  legacyHeaders: false,
});

export default function rateLimiter(req, res, next) {
  // Skip auth status checks
  if (req.path === "/api/auth/me") {
    return next();
  }
  return apiLimiter(req, res, next);
}
