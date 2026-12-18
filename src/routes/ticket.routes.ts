import { Router } from "express";
import { verifyTicket, getMyTickets } from "../controllers/ticket.controller";
import { protect, restrictTo } from "../middleware/auth.middleware";

const router = Router();

router.post("/verify", protect, restrictTo("creator"), verifyTicket);
router.get("/my", protect, restrictTo("eventee"), getMyTickets);

export default router;
