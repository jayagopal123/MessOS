import { Request, Response } from "express";
import { CouponService } from "../services/coupon.service";
import {
  GenerateStudentCouponSchema,
  GenerateStudentSelfCouponSchema,
  GenerateVisitorCouponSchema,
  GenerateSpecialOccasionCouponsSchema,
  ClaimItemSchema,
  ValidateCouponSchema,
} from "../models/coupon.model";
import { z } from "zod";

const couponService = new CouponService();

/**
 * Generate coupon for a student - Admin only
 */
export const generateStudentCoupon = async (req: Request, res: Response) => {
  try {
    const validatedData = GenerateStudentCouponSchema.parse(req.body);

    if (!req.user) {
      res.status(401).json({ error: "Unauthorized" });
      return;
    }

    const coupon = await couponService.generateStudentCoupon(
      req.user.id,
      validatedData,
    );

    res.status(201).json({
      message: "Student coupon generated successfully",
      coupon: {
        code: coupon.code,
        type: coupon.type,
        meal_type: coupon.meal_type,
        meal_date: coupon.meal_date,
        expires_at: coupon.expires_at,
      },
    });
  } catch (error: any) {
    if (error instanceof z.ZodError) {
      res.status(400).json({ error: error.issues });
    } else {
      res.status(400).json({ error: error.message });
    }
  }
};

/**
 * Generate coupon for logged-in student
 */
export const generateMyCoupon = async (req: Request, res: Response) => {
  try {
    const validatedData = GenerateStudentSelfCouponSchema.parse(req.body);

    if (!req.user) {
      res.status(401).json({ error: "Unauthorized" });
      return;
    }

    const coupon = await couponService.generateStudentSelfCoupon(
      req.user.id,
      validatedData,
    );

    res.status(201).json({
      message: "Student coupon generated successfully",
      coupon: {
        code: coupon.code,
        type: coupon.type,
        meal_type: coupon.meal_type,
        meal_date: coupon.meal_date,
        expires_at: coupon.expires_at,
      },
    });
  } catch (error: any) {
    if (error instanceof z.ZodError) {
      res.status(400).json({ error: error.issues });
    } else {
      res.status(400).json({ error: error.message });
    }
  }
};

/**
 * Generate coupon for visitor - Admin only
 */
export const generateVisitorCoupon = async (req: Request, res: Response) => {
  try {
    const validatedData = GenerateVisitorCouponSchema.parse(req.body);

    if (!req.user) {
      res.status(401).json({ error: "Unauthorized" });
      return;
    }

    const coupon = await couponService.generateVisitorCoupon(
      req.user.id,
      validatedData,
    );

    res.status(201).json({
      message: "Visitor coupon generated successfully",
      coupon: {
        code: coupon.code,
        type: coupon.type,
        visitor_name: coupon.visitor_name,
        meal_type: coupon.meal_type,
        meal_date: coupon.meal_date,
        expires_at: coupon.expires_at,
      },
    });
  } catch (error: any) {
    if (error instanceof z.ZodError) {
      res.status(400).json({ error: error.issues });
    } else {
      res.status(400).json({ error: error.message });
    }
  }
};

/**
 * Generate special occasion coupons for all/selected students - Admin only
 */
export const generateSpecialOccasionCoupons = async (
  req: Request,
  res: Response,
) => {
  try {
    const validatedData = GenerateSpecialOccasionCouponsSchema.parse(req.body);

    if (!req.user) {
      res.status(401).json({ error: "Unauthorized" });
      return;
    }

    const result = await couponService.generateSpecialOccasionCoupons(
      req.user.id,
      validatedData,
    );

    res.status(201).json({
      message: "Special occasion coupons generated successfully",
      occasion_name: validatedData.occasion_name,
      created: result.created,
      skipped: result.skipped,
    });
  } catch (error: any) {
    if (error instanceof z.ZodError) {
      res.status(400).json({ error: error.issues });
    } else {
      res.status(400).json({ error: error.message });
    }
  }
};

/**
 * Validate a coupon - Mess staff
 */
export const validateCoupon = async (req: Request, res: Response) => {
  try {
    const validatedData = ValidateCouponSchema.parse(req.body);

    const result = await couponService.validateCoupon(
      validatedData.coupon_code,
    );

    if (!result) {
      res.status(404).json({ error: "Invalid coupon code" });
      return;
    }

    const { coupon, isValidNow, reason } = result;

    res.status(200).json({
      valid: isValidNow,
      reason,
      coupon: {
        code: coupon.code,
        type: coupon.type,
        status: coupon.status,
        meal_type: coupon.meal_type,
        meal_date: coupon.meal_date,
        items_claimed: coupon.items_claimed,
        student: coupon.student_id,
        visitor_name: coupon.visitor_name,
        occasion_name: coupon.occasion_name,
      },
    });
  } catch (error: any) {
    if (error instanceof z.ZodError) {
      res.status(400).json({ error: error.issues });
    } else {
      res.status(400).json({ error: error.message });
    }
  }
};

/**
 * Claim an item using coupon - Mess staff
 */
export const claimItem = async (req: Request, res: Response) => {
  try {
    const validatedData = ClaimItemSchema.parse(req.body);

    if (!req.user) {
      res.status(401).json({ error: "Unauthorized" });
      return;
    }

    const coupon = await couponService.claimItem(validatedData, req.user.id);

    res.status(200).json({
      message: `Item "${validatedData.item_name}" claimed successfully`,
      coupon: {
        code: coupon.code,
        status: coupon.status,
        items_claimed: coupon.items_claimed,
      },
    });
  } catch (error: any) {
    if (error instanceof z.ZodError) {
      res.status(400).json({ error: error.issues });
    } else {
      res.status(400).json({ error: error.message });
    }
  }
};

/**
 * Get user's coupons
 */
export const getMyCoupons = async (req: Request, res: Response) => {
  try {
    if (!req.user) {
      res.status(401).json({ error: "Unauthorized" });
      return;
    }

    const coupons = await couponService.getUserCoupons(req.user.id);
    res.status(200).json(coupons);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

/**
 * Get all coupons (admin)
 */
export const getAllCoupons = async (req: Request, res: Response) => {
  try {
    const { startDate, endDate, type, status, limit } = req.query;

    const coupons = await couponService.getAllCoupons({
      startDate: startDate as string,
      endDate: endDate as string,
      type: type as string,
      status: status as string,
      limit: limit ? parseInt(limit as string) : undefined,
    });

    res.status(200).json(coupons);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

/**
 * Get coupon statistics for a meal - Admin only
 */
export const getMealCouponStats = async (req: Request, res: Response) => {
  try {
    const mealId = req.params.mealId as string;

    const stats = await couponService.getMealCouponStats(mealId);
    res.status(200).json(stats);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};
