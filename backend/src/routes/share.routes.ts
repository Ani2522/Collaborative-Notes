import { Router } from "express";
import { protect } from "../middlewares/auth.middleware";
import {
  createShare,
  getShares,
  getSharedNote,
  updateShare,
  deleteShare,
} from "../controllers/share.controller";

const router = Router();

router.post("/notes/:id/share", protect, createShare);
router.get("/notes/:id/shares", protect, getShares);
router.get("/shared/:token", getSharedNote);
router.put("/shares/:shareId", protect, updateShare);
router.delete("/shares/:shareId", protect, deleteShare);

export default router;

