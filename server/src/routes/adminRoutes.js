// src/routes/adminRoutes.js
import express from "express";
import {
  getPendingResources,
  updateResourceStatus,
  deleteResource,
  getLogs,
  getAllResourcesForAdmin,
  approveResource,
  rejectResource,
} from "../controllers/adminController.js";
import { protect } from "../middleware/authMiddleware.js";
import { isAdmin } from "../middleware/adminMiddleware.js";

const router = express.Router();

// Protect all admin routes
router.use(protect, isAdmin);

// listing
router.get("/resources/pending", getPendingResources);
router.get("/resources/all", getAllResourcesForAdmin);

// ---- Moderate (supports URL param OR body OR query) ----
router.put("/resources/:id/status", updateResourceStatus); // URL param style
router.put("/resources/status", updateResourceStatus);     // body/query style

router.post("/resources/approve", approveResource);        // body/query: { id }
router.post("/resources/:id/approve", approveResource);    // URL param

router.post("/resources/reject", rejectResource);          // body/query: { id, reason? }
router.post("/resources/:id/reject", rejectResource);      // URL param

// ---- Delete (supports both styles) ----
router.delete("/resources/:id", deleteResource);           // URL param
router.delete("/resources", deleteResource);               // body/query: { id }

router.get("/logs", getLogs);

export default router;
