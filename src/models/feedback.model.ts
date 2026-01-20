import mongoose, { Schema, Document } from "mongoose";

export interface IFeedback extends Document {
  meal: mongoose.Types.ObjectId;
  feedback_token: string;
  rating: number;
  comment?: string;
  quality_indicators?: Map<string, any>;
  submitted_at: Date;
}

const FeedbackSchema = new Schema({
  meal: { type: mongoose.Schema.Types.ObjectId, ref: "Meal", required: true },
  feedback_token: { type: String, required: true },
  rating: { type: Number, min: 1, max: 5, required: true },
  comment: String,
  quality_indicators: { type: Map, of: Schema.Types.Mixed },
  submitted_at: { type: Date, default: Date.now },
});

FeedbackSchema.index({ meal: 1 });

import { z } from "zod";

export const SubmitFeedbackSchema = z.object({
  meal_id: z.string(),
  rating: z.number().min(1).max(5),
  comment: z.string().optional(),
  quality_indicators: z.record(z.string(), z.any()).optional(),
  // student_id comes from auth token to generate anonymous token backend-side
});

export type SubmitFeedbackDTO = z.infer<typeof SubmitFeedbackSchema>;

export default mongoose.model<IFeedback>("Feedback", FeedbackSchema);
