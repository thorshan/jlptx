import { Router } from "express";

import {
  getSections,
  createSections,
  updateSection,
  deleteSection,
} from "../controllers/sectionController.js";
import { auth, admin } from "../middleware/authMiddleware.js";

const router = Router();

router.get("/", auth, getSections);
router.post("/", auth, admin, createSections);
router.put("/:id", auth, admin, updateSection);
router.delete("/:id", auth, admin, deleteSection);

export default router;
