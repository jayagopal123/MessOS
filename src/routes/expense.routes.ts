import { Router } from "express";
import {
  uploadBillPDF,
  getExpenses,
  getExpenseChartData,
  getExpenseSummary,
} from "../controllers/expense.controller";
import { authenticate, authorize } from "../middleware/auth.middleware";
import { uploadPDFMemory } from "../middleware/upload.middleware";

const router = Router();

// Admin only: Upload bill PDF (manual entry NOT allowed)
router.post(
  "/upload-bill",
  authenticate,
  authorize(["admin"]),
  uploadPDFMemory.single("bill_pdf"),
  uploadBillPDF,
);

// View expenses (authenticated users can view for transparency)
router.get("/", authenticate, getExpenses);

// Chart data for visualization
router.get("/chart", authenticate, getExpenseChartData);

// Get expense summary for a period (admin only)
router.get("/summary", authenticate, authorize(["admin"]), getExpenseSummary);

export default router;
