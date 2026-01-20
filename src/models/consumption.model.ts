import mongoose, { Schema, Document } from "mongoose";

export interface IConsumption extends Document {
  student: mongoose.Types.ObjectId; // Reference to User
  meal: mongoose.Types.ObjectId; // Reference to Meal
  meal_item_id: mongoose.Types.ObjectId; // ID of item within Meal items array
  consumed_at: Date;
}

const ConsumptionSchema = new Schema({
  student: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true,
  },
  meal: { type: mongoose.Schema.Types.ObjectId, ref: "Meal", required: true },
  meal_item_id: { type: mongoose.Schema.Types.ObjectId, required: true },
  consumed_at: { type: Date, default: Date.now },
});

// Indexes for analytics/dashboard
// Indexes for analytics/dashboard
ConsumptionSchema.index({ student: 1, consumed_at: -1 });
ConsumptionSchema.index({ meal: 1 });
// STRICT UNIQUENESS: Prevent double consumption
ConsumptionSchema.index(
  { student: 1, meal: 1, meal_item_id: 1 },
  { unique: true },
);

import { z } from "zod";

export const RecordConsumptionSchema = z.object({
  meal_id: z.string(),
  meal_item_id: z.string(),
  // student_id comes from auth token
});

export type RecordConsumptionDTO = z.infer<typeof RecordConsumptionSchema>;

export default mongoose.model<IConsumption>("Consumption", ConsumptionSchema);
