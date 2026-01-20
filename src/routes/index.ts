import { Router } from "express";
import authRoutes from "./auth.routes";
import mealRoutes from "./meal.routes";
import consumptionRoutes from "./consumption.routes";
import feedbackRoutes from "./feedback.routes";
import couponRoutes from "./coupon.routes";
import expenseRoutes from "./expense.routes";
import analyticsRoutes from "./analytics.routes";

const router = Router();

router.use("/auth", authRoutes);
router.use("/meals", mealRoutes);
router.use("/consumption", consumptionRoutes);
router.use("/feedback", feedbackRoutes);
router.use("/coupons", couponRoutes);
router.use("/expenses", expenseRoutes);
router.use("/analytics", analyticsRoutes);

export default router;
