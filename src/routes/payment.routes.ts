import { Router } from "express";
import {
  startPayment,
  confirmPayment,
} from "../controllers/payment.controller";
import { protect, restrictTo } from "../middleware/auth.middleware";

const router = Router();

router.post("/initialize", protect, restrictTo("eventee"), startPayment);
router.get("/verify/:reference", confirmPayment);

export default router;
