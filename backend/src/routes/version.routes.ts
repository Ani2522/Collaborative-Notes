import { Router } from "express";
import { protect } from "../middlewares/auth.middleware";
import { getVersions, getVersion, restoreVersion } from "../controllers/version.controller";

const router = Router();

router.get("/notes/:id/versions", protect, getVersions);
router.get("/notes/:id/versions/:versionId", protect, getVersion);
router.post("/notes/:id/versions/:versionId/restore", protect, restoreVersion);

export default router;

