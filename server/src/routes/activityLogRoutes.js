// src/routes/activityLogRoutes.js
import express from "express";
import { getAllLogs, getMyLogs } from "../controllers/activityLogController.js";
import { protect } from "../middleware/authMiddleware.js";
import { isAdmin } from "../middleware/adminMiddleware.js";

const router = express.Router();

// Admin-only: Get all logs
router.get("/all", protect, isAdmin, getAllLogs);

// Logged-in user: Get own logs
router.get("/my", protect, getMyLogs);

export default router;
