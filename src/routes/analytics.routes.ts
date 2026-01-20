import { Router } from "express";
import {
  getDailyReport,
  getMonthlyReport,
  getDashboardStats,
} from "../controllers/analytics.controller";
import { authenticate, authorize } from "../middleware/auth.middleware";

const router = Router();

// Admin only analytics
router.get("/daily", authenticate, authorize(["admin"]), getDailyReport);

router.get("/monthly", authenticate, authorize(["admin"]), getMonthlyReport);

router.get("/dashboard", authenticate, authorize(["admin"]), getDashboardStats);

export default router;
