import { Router } from "express";
import {
  createRequest,
  getRequests,
  updateRequest,
  deleteRequest,
} from "../controllers/requestController.js";
import { auth, admin } from "../middleware/authMiddleware.js";

const router = Router();

// Public route for creating requests
router.post("/", createRequest);

// Protected admin routes
router.get("/", auth, admin, getRequests);
router.put("/:id", auth, admin, updateRequest);
router.delete("/:id", auth, admin, deleteRequest);

export default router;
