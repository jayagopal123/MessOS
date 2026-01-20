import mongoose, { Schema, Document } from "mongoose";
import { z } from "zod";

export interface IMealItem {
  name: string;
  description?: string;
  is_veg: boolean;
  is_available: boolean;
}

export interface IMeal extends Document {
  meal_date: Date;
  day_of_week: string;
  type: "BREAKFAST" | "LUNCH" | "DINNER";
  status: "PLANNED" | "SERVING" | "CLOSED";
  items: IMealItem[];
  source: "manual" | "pdf_upload";
  uploaded_by?: mongoose.Types.ObjectId;
  created_at: Date;
}

const MealItemSchema = new Schema({
  name: { type: String, required: true },
  description: String,
  is_veg: { type: Boolean, default: true },
  is_available: { type: Boolean, default: true },
});

const MealSchema = new Schema({
  meal_date: { type: Date, required: true },
  day_of_week: {
    type: String,
    enum: [
      "MONDAY",
      "TUESDAY",
      "WEDNESDAY",
      "THURSDAY",
      "FRIDAY",
      "SATURDAY",
      "SUNDAY",
    ],
    required: true,
  },
  type: {
    type: String,
    enum: ["BREAKFAST", "LUNCH", "DINNER"],
    required: true,
  },
  status: {
    type: String,
    enum: ["PLANNED", "SERVING", "CLOSED"],
    default: "PLANNED",
  },
  items: [MealItemSchema],
  source: {
    type: String,
    enum: ["manual", "pdf_upload"],
    default: "manual",
  },
  uploaded_by: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  created_at: { type: Date, default: Date.now },
});

// Index to ensure unique meal per slot
MealSchema.index({ meal_date: 1, type: 1 }, { unique: true });

// Zod Schemas
export const MealTypeEnum = z.enum(["BREAKFAST", "LUNCH", "DINNER"]);
export const MealStatusEnum = z.enum(["PLANNED", "SERVING", "CLOSED"]);

export const CreateMealItemSchema = z.object({
  name: z.string().min(1),
  description: z.string().optional(),
  is_veg: z.boolean().default(true),
  is_available: z.boolean().default(true),
});

export const CreateMealSchema = z.object({
  meal_date: z.string().transform((str) => new Date(str)),
  type: MealTypeEnum,
  items: z.array(CreateMealItemSchema).min(1),
});

export const UpdateMealStatusSchema = z.object({
  status: MealStatusEnum,
});

export const ToggleItemAvailabilitySchema = z.object({
  meal_id: z.string(),
  item_name: z.string(),
  is_available: z.boolean(),
});

export type CreateMealDTO = z.infer<typeof CreateMealSchema>;

export default mongoose.model<IMeal>("Meal", MealSchema);
