import { Router } from "express";
import {
  submitFeedback,
  getAllFeedback,
  getMealFeedback,
  getFeedbackSummary,
  getRecentFeedbackTrends,
} from "../controllers/feedback.controller";
import { authenticate, authorize } from "../middleware/auth.middleware";

const router = Router();

// User submits feedback
router.post("/", authenticate, submitFeedback);

// Get all feedback (admin only)
router.get("/all", authenticate, authorize(["admin"]), getAllFeedback);

// Get feedback for a meal (admin only)
router.get(
  "/meal/:mealId",
  authenticate,
  authorize(["admin"]),
  getMealFeedback,
);

// Get feedback summary for a meal (admin only)
router.get(
  "/summary/:mealId",
  authenticate,
  authorize(["admin"]),
  getFeedbackSummary,
);

// Get feedback trends (admin only)
router.get(
  "/trends",
  authenticate,
  authorize(["admin"]),
  getRecentFeedbackTrends,
);

export default router;
