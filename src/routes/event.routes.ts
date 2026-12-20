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
// "/my" must stay above "/:id", or Express reads "my" as an event id.
router.get("/:id", protect, getEvent);

export default router;
