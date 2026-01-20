import mongoose, { Schema, Document } from "mongoose";
import { z } from "zod";

export interface IExpense extends Document {
  amount: number;
  date: Date;
  vendor?: string;
  items_summary?: string;
  source: "pdf_bill"; // Only PDF bills allowed - no manual entry
  uploaded_by: mongoose.Types.ObjectId;
  raw_text?: string;
  created_at: Date;
}

const ExpenseSchema = new Schema({
  amount: { type: Number, required: true },
  date: { type: Date, required: true },
  vendor: String,
  items_summary: String,
  source: {
    type: String,
    enum: ["pdf_bill"],
    default: "pdf_bill",
    required: true,
  },
  uploaded_by: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true,
  },
  raw_text: String,
  created_at: { type: Date, default: Date.now },
});

// Index for date-based queries
ExpenseSchema.index({ date: 1 });

// Prevent duplicate entries for same date
ExpenseSchema.index({ date: 1 }, { unique: true });

// Zod schema for expense retrieval query
export const ExpenseQuerySchema = z.object({
  start_date: z.string().optional(),
  end_date: z.string().optional(),
  limit: z
    .string()
    .optional()
    .transform((val) => (val ? parseInt(val) : 30)),
});

export type ExpenseQueryDTO = z.infer<typeof ExpenseQuerySchema>;

export default mongoose.model<IExpense>("Expense", ExpenseSchema);
