import { Router } from "express";
import {
  getExams,
  createExam,
  updateExam,
  deleteExam,
  getExam,
} from "../controllers/examController.js";
import { auth, admin } from "../middleware/authMiddleware.js";

const router = Router();

router.get("/", auth, getExams);
router.post("/", auth, admin, createExam);
router.get("/:id", auth, getExam);
router.put("/:id", auth, admin, updateExam);
router.delete("/:id", auth, admin, deleteExam);

export default router;
