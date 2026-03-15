// server/src/server.js
import dotenv from "dotenv";
dotenv.config();

import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import path from "path";

import { connectDB } from "./config/database.js";

import authRoutes from "./routes/authRoutes.js";
import resourceRoutes from "./routes/resourceRoutes.js";
import adminRoutes from "./routes/adminRoutes.js";
import rateLimiter from "./middleware/rateLimiter.js";
import activityLogRoutes from "./routes/activityLogRoutes.js";

const app = express();

// ✅ Show MongoDB-related environment variables (debug only)
console.log("🔑 Environment Variables Loaded:", {
  MONGO_URI: process.env.MONGO_URI ? "✅ SET" : "❌ MISSING",
  PORT: process.env.PORT,
  JWT_SECRET: process.env.JWT_SECRET ? "✅ SET" : "❌ MISSING",
  EMAIL_FROM: process.env.EMAIL_FROM,
  EMAIL_PASS: process.env.EMAIL_PASS ? "✅ SET" : "❌ MISSING",
});

// ✅ Connect to MongoDB
connectDB()
  .then(() => console.log("✅ MongoDB Connected"))
  .catch((err) => {
    console.error("❌ MongoDB Connection Failed:", err.message);
    process.exit(1); // stop server if DB fails
  });

// ✅ Middleware
app.use(
  cors({
    origin: "http://localhost:5173",
    credentials: true,
  })
);
app.use(express.json());
app.use(express.urlencoded({ extended: true })); // 🔑 handle form data too
app.use(cookieParser());

// ✅ Serve uploads folder for static files
app.use("/uploads", express.static(path.join(process.cwd(), "uploads")));

// ✅ Mount routes
app.use("/api/auth", authRoutes); // 🚀 auth routes (no limiter)
app.use("/api/resources", rateLimiter, resourceRoutes); // 🚦 limited
app.use("/api/admin", rateLimiter, adminRoutes);        // 🚦 limited
app.use("/api/activity-logs", rateLimiter, activityLogRoutes); // 🚦 limited
app.use("/api/auth", authRoutes);

console.log("📌 Routes registered: /api/auth, /api/resources, /api/admin, /api/activity-logs");

// ✅ Fallback for unknown routes
app.use((req, res, next) => {
  res.status(404).json({ message: `Route not found: ${req.originalUrl}` });
});

// ✅ Global error handler
app.use((err, req, res, next) => {
  console.error("🔥 Server Error:", err.stack || err.message);
  res.status(err.status || 500).json({
    message: err.message || "Internal Server Error",
  });
});

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => console.log(`🚀 Server running on port ${PORT}`));
