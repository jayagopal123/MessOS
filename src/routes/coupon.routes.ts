import { Router } from "express";
import {
  generateStudentCoupon,
  generateMyCoupon,
  generateVisitorCoupon,
  generateSpecialOccasionCoupons,
  validateCoupon,
  claimItem,
  getMyCoupons,
  getMealCouponStats,
  getAllCoupons,
} from "../controllers/coupon.controller";
import { authenticate, authorize } from "../middleware/auth.middleware";

const router = Router();

// Student: Generate own coupon
router.post("/student", authenticate, generateMyCoupon);

// Admin only: Generate coupons
router.post(
  "/generate/student",
  authenticate,
  authorize(["admin"]),
  generateStudentCoupon,
);

router.post(
  "/generate/visitor",
  authenticate,
  authorize(["admin"]),
  generateVisitorCoupon,
);

router.post(
  "/generate/special-occasion",
  authenticate,
  authorize(["admin"]),
  generateSpecialOccasionCoupons,
);

// Mess staff: Validate and claim
router.post("/validate", authenticate, validateCoupon);
router.post("/claim", authenticate, claimItem);

// User: Get my coupons
router.get("/my-coupons", authenticate, getMyCoupons);

// Admin: Get all coupons
router.get("/all", authenticate, authorize(["admin"]), getAllCoupons);

// Admin: Get meal coupon stats
router.get(
  "/stats/:mealId",
  authenticate,
  authorize(["admin"]),
  getMealCouponStats,
);

export default router;
