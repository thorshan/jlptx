import { Router } from "express";
import {
  getQuestions,
  createQuestion,
  updateQuestion,
  deleteQuestion,
} from "../controllers/questionController.js";
import { auth, admin } from "../middleware/authMiddleware.js";

const router = Router();

router.get("/", auth, getQuestions);
router.post("/", auth, admin, createQuestion);
router.put("/:id", auth, admin, updateQuestion);
router.delete("/:id", auth, admin, deleteQuestion);

export default router;
