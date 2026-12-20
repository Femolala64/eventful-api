import { Router } from "express";
import {
  startPayment,
  confirmPayment,
} from "../controllers/payment.controller";
import { protect, restrictTo } from "../middleware/auth.middleware";

const router = Router();

router.post("/initialize", protect, restrictTo("eventee"), startPayment);
// Public by design: Paystack redirects the browser here after checkout, and a
// browser redirect carries no Authorization header. The reference is a UUID.
router.get("/verify/:reference", confirmPayment);

export default router;
