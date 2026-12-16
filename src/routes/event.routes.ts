import { Router } from "express";
import {
  getAllEvents,
  getMyEvents,
  getEvent,
  createEvent,
} from "../controllers/event.controllers";
import { protect, restrictTo } from "../middleware/auth.middleware";

const router = Router();

router.post("/", protect, restrictTo("creator"), createEvent);
router.get("/", protect, getAllEvents);
router.get("/my", protect, restrictTo("creator"), getMyEvents);
router.get("/:id", protect, getEvent);

export default router;
