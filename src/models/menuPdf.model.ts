import mongoose, { Schema, Document } from "mongoose";

export interface IMenuPdf extends Document {
  filename: string;
  original_name: string;
  data: Buffer;
  content_type: string;
  uploaded_by: mongoose.Types.ObjectId;
  start_date: Date;
  expires_at: Date;
  created_at: Date;
}

const MenuPdfSchema = new Schema({
  filename: { type: String, required: true },
  original_name: { type: String, required: true },
  data: { type: Buffer, required: true },
  content_type: { type: String, default: "application/pdf" },
  uploaded_by: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true,
  },
  start_date: { type: Date, required: true },
  expires_at: { type: Date, required: true },
  created_at: { type: Date, default: Date.now },
});

// Index for automatic cleanup of expired PDFs
MenuPdfSchema.index({ expires_at: 1 }, { expireAfterSeconds: 0 });

export default mongoose.model<IMenuPdf>("MenuPdf", MenuPdfSchema);
