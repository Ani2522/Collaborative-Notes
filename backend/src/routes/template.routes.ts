import { Router } from "express";
import { protect } from "../middlewares/auth.middleware";
import { getTemplates, createTemplate, useTemplate } from "../controllers/template.controller";

const router = Router();

router.get("/templates", protect, getTemplates);
router.post("/templates", protect, createTemplate);
router.post("/templates/:templateId/use", protect, useTemplate);

export default router;

