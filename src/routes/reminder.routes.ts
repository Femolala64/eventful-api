import { Router } from "express";
import {
  createReminder,
  getMyReminders,
  deleteReminder,
} from "../controllers/reminder.controllers";
import { protect, restrictTo } from "../middleware/auth.middleware";

const router = Router();
router.post("/", protect, restrictTo("eventee"), createReminder);
router.get("/my", protect, getMyReminders);
router.delete("/:id", protect, deleteReminder);

export default router;
