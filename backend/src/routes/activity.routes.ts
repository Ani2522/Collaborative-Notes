import { Router } from "express";
import { protect } from "../middlewares/auth.middleware";
import { getActivities } from "../controllers/activity.controller";

const router = Router();

router.get("/activities", protect, getActivities);

export default router;

