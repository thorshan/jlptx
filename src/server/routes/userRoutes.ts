import { Router } from "express";
import {
  clearUsers,
  createGuest,
  createUsers,
  getAllUsers,
  getUser,
  loginAdmin,
  loginUser,
  updateName,
  updateRole,
  updateUser,
} from "../controllers/userController.js";
import { auth, admin, sAdmin } from "../middleware/authMiddleware.js";

const router = Router();

// Public routes
router.get("/", getAllUsers);
router.post("/", auth, admin, createUsers);
router.post("/guest", createGuest);
router.post("/auth", loginUser);
router.post("/auth/admin", loginAdmin);

// Authenticated routes
router.get("/:id", auth, getUser);
router.put("/:id", auth, updateUser);
router.put("/:id/update-name", auth, updateName);
router.delete("/:id", auth, clearUsers);

// Admin-only routes
router.put("/:id/role", auth, sAdmin, updateRole);

export default router;
