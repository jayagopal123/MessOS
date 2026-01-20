import mongoose, { Schema, Document } from "mongoose";
import { z } from "zod";

export type CouponType = "student" | "visitor" | "special_occasion";
export type CouponStatus = "ACTIVE" | "REDEEMED" | "EXPIRED";

export interface ICoupon extends Document {
  code: string;
  type: CouponType;
  student_id?: mongoose.Types.ObjectId; // For student coupons
  visitor_name?: string; // For visitor coupons
  occasion_name?: string; // For special occasion coupons
  meal_id: mongoose.Types.ObjectId;
  meal_type: "BREAKFAST" | "LUNCH" | "DINNER";
  meal_date: Date;
  items_claimed: string[]; // Track which items have been claimed
  status: CouponStatus;
  generated_by: mongoose.Types.ObjectId;
  redeemed_at?: Date;
  redeemed_by_staff?: mongoose.Types.ObjectId;
  created_at: Date;
  expires_at: Date;
}

const CouponSchema = new Schema({
  code: { type: String, required: true, unique: true },
  type: {
    type: String,
    enum: ["student", "visitor", "special_occasion"],
    required: true,
  },
  student_id: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  visitor_name: String,
  occasion_name: String,
  meal_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Meal",
    required: true,
  },
  meal_type: {
    type: String,
    enum: ["BREAKFAST", "LUNCH", "DINNER"],
    required: true,
  },
  meal_date: { type: Date, required: true },
  items_claimed: [{ type: String }],
  status: {
    type: String,
    enum: ["ACTIVE", "REDEEMED", "EXPIRED"],
    default: "ACTIVE",
  },
  generated_by: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true,
  },
  redeemed_at: Date,
  redeemed_by_staff: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  created_at: { type: Date, default: Date.now },
  expires_at: { type: Date, required: true },
});

// Index for efficient queries
CouponSchema.index({ student_id: 1, meal_id: 1 });
CouponSchema.index({ code: 1 });
CouponSchema.index({ status: 1 });

// Zod Schemas
export const GenerateStudentCouponSchema = z.object({
  student_id: z.string(),
  meal_id: z.string(),
});

const StudentMealTypeSchema = z.enum(["BREAKFAST", "LUNCH", "DINNER"]);

export const GenerateStudentSelfCouponSchema = z.object({
  meal_type: z
    .string()
    .transform((value) => value.toUpperCase())
    .pipe(StudentMealTypeSchema),
  date: z.string().min(10),
});

export const GenerateVisitorCouponSchema = z.object({
  visitor_name: z.string().min(2),
  meal_id: z.string(),
});

export const GenerateSpecialOccasionCouponsSchema = z.object({
  occasion_name: z.string().min(2),
  meal_id: z.string(),
  student_ids: z.array(z.string()).optional(), // If empty, generate for all students
});

export const ClaimItemSchema = z.object({
  coupon_code: z.string().min(6),
  item_name: z.string(),
});

export const ValidateCouponSchema = z.object({
  coupon_code: z.string().min(6),
});

export type GenerateStudentCouponDTO = z.infer<
  typeof GenerateStudentCouponSchema
>;
export type GenerateStudentSelfCouponDTO = z.infer<
  typeof GenerateStudentSelfCouponSchema
>;
export type GenerateVisitorCouponDTO = z.infer<
  typeof GenerateVisitorCouponSchema
>;
export type GenerateSpecialOccasionCouponsDTO = z.infer<
  typeof GenerateSpecialOccasionCouponsSchema
>;
export type ClaimItemDTO = z.infer<typeof ClaimItemSchema>;

export default mongoose.model<ICoupon>("Coupon", CouponSchema);
