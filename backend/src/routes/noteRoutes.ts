import { Router } from "express";
import { protect } from "../middlewares/auth.middleware";
import { getNotes, getNote, createNote, updateNote, deleteNote } from "../controllers/notes.controller";

const router = Router();

router.get("/", protect, getNotes);
router.get("/:id", protect, getNote);
router.post("/", protect, createNote);
router.put("/:id", protect, updateNote);
router.delete("/:id", protect, deleteNote);

export default router;
