// src/routes/resourceRoutes.js
import express from "express";
import upload from "../config/multerConfig.js";
import { protect } from "../middleware/authMiddleware.js";
import {
  uploadResource,
  getResourcesByUser,
  getAllApprovedResources,
  getCategories,
  getSubjects,
  getResourceById,
  getDashboardData,
  updateResource,
  deleteResource,
  downloadResourceFile,
  addRating,
  addComment,
  getAllResourcesForAdmin,
  getProfileData,
} from "../controllers/resourceController.js";

const router = express.Router();

// --- PUBLIC ROUTES ---
router.get("/", getAllApprovedResources);
router.get("/approved", getAllApprovedResources);
router.get("/categories", getCategories);
router.get("/subjects", getSubjects);

// --- PROTECTED ROUTES ---
router.use(protect);

// Profile data
router.get("/profile", getProfileData);

// My uploads
router.get("/my-uploads", getResourcesByUser);
router.get("/dashboard", getDashboardData);

// Admin-only (still gated by controller)
router.get("/admin/all", getAllResourcesForAdmin);

// Upload resource
router.post("/upload", upload.single("file"), uploadResource);

// Resource actions
router.get("/:id", getResourceById);
router.put("/:id", upload.single("file"), updateResource);
router.delete("/:id", deleteResource);
router.get("/resources/:resourceId/download/:filename", downloadResourceFile);

// Ratings & Comments
router.post("/:id/rate", addRating);
router.post("/:id/comment", addComment);

export default router;
