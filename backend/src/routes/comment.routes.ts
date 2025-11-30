import { Router } from "express";
import { protect } from "../middlewares/auth.middleware";
import {
  getComments,
  createComment,
  updateComment,
  resolveComment,
  deleteComment,
} from "../controllers/comment.controller";

const router = Router();

router.get("/notes/:id/comments", protect, getComments);
router.post("/notes/:id/comments", protect, createComment);
router.put("/comments/:commentId", protect, updateComment);
router.post("/comments/:commentId/resolve", protect, resolveComment);
router.delete("/comments/:commentId", protect, deleteComment);

export default router;

