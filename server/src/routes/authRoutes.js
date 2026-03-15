// src/routes/authRoutes.js
import express from "express";
import {
  register,
  login,
  getCurrentUser,
  logout,   // ✅ make sure this is imported
} from "../controllers/authController.js";
import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();

router.post("/register", register);
router.post("/login", login);
router.post("/logout", logout); // ✅ logout now defined
router.get("/me", protect, getCurrentUser);

export default router;
