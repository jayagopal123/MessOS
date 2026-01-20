import { Router, Request, Response, NextFunction } from "express";
import {
  createMeal,
  getMeals,
  getTodayMeals,
  getWeeklyMenu,
  uploadMenuPDF,
  updateMealStatus,
  toggleItemAvailability,
  getMenuPdf,
  getMenuPdfInfo,
} from "../controllers/meal.controller";
import { authenticate, authorize } from "../middleware/auth.middleware";
import { uploadPDFMemory } from "../middleware/upload.middleware";

const router = Router();

// Multer error handler
const handleMulterError = (
  err: any,
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  if (err) {
    console.error("Multer error:", err.message);
    return res.status(400).json({ error: err.message });
  }
  next();
};

// Public or Authenticated routes
router.get("/", authenticate, getMeals);
router.get("/today", authenticate, getTodayMeals);
router.get("/weekly", authenticate, getWeeklyMenu);
router.get("/pdf", authenticate, getMenuPdf);
router.get("/pdf/info", authenticate, getMenuPdfInfo);

// Admin only routes
router.post("/", authenticate, authorize(["admin"]), createMeal);
router.post(
  "/upload-menu",
  authenticate,
  authorize(["admin"]),
  (req: Request, res: Response, next: NextFunction) => {
    console.log("=== Starting file upload ===");
    console.log("Content-Type:", req.headers["content-type"]);
    console.log("Body before multer:", req.body);

    uploadPDFMemory.single("menu_pdf")(req, res, (err: unknown) => {
      if (err) {
        const error = err as Error;
        console.error("Multer error:", error.message);
        return res
          .status(400)
          .json({ error: `Upload failed: ${error.message}` });
      }

      console.log("Body after multer:", req.body);
      console.log("File after multer:", req.file);

      if (!req.file) {
        console.error("No file received");
        return res
          .status(400)
          .json({ error: "No PDF file received. Please select a file." });
      }

      console.log(
        "File received:",
        req.file.originalname,
        req.file.size,
        "bytes",
        req.file.mimetype,
      );

      next();
    });
  },
  uploadMenuPDF,
);
router.patch(
  "/:id/status",
  authenticate,
  authorize(["admin"]),
  updateMealStatus,
);
router.patch(
  "/toggle-item",
  authenticate,
  authorize(["admin"]),
  toggleItemAvailability,
);

export default router;
