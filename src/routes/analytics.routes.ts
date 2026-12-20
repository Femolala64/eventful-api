import { Router } from "express";
import { protect, restrictTo } from "../middleware/auth.middleware";
import {
  getCreatorSummary,
  getEventAnalytics,
} from "../controllers/analytics.controller";

const router = Router();
router.get("/summary", protect, restrictTo("creator"), getCreatorSummary);
router.get("/:eventId", protect, restrictTo("creator"), getEventAnalytics);
export default router;
