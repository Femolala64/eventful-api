import Router from "express";
import { getShareLinks } from "../controllers/share.controllers";

const router = Router();
router.get("/:eventId", getShareLinks);
export default router;
