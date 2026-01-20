import { Request, Response } from "express";
import { MealService } from "../services/meal.service";
import {
  CreateMealSchema,
  UpdateMealStatusSchema,
  ToggleItemAvailabilitySchema,
} from "../models/meal.model";
import { z } from "zod";

const mealService = new MealService();

export const getWeeklyMenu = async (req: Request, res: Response) => {
  try {
    const meals = await mealService.getWeeklyMenu();
    res.status(200).json(meals);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

export const createMeal = async (req: Request, res: Response) => {
  try {
    const validatedData = CreateMealSchema.parse(req.body);
    const meal = await mealService.createMeal(validatedData, req.user?.id);
    res.status(201).json(meal);
  } catch (error: any) {
    if (error instanceof z.ZodError) {
      res.status(400).json({ error: error.issues });
    } else {
      res.status(400).json({ error: error.message });
    }
  }
};

export const getMeals = async (req: Request, res: Response) => {
  try {
    const meals = await mealService.getUpcomingMeals();
    res.status(200).json(meals);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

export const getTodayMeals = async (req: Request, res: Response) => {
  try {
    const meals = await mealService.getTodayMeals();
    res.status(200).json(meals);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

export const uploadMenuPDF = async (req: Request, res: Response) => {
  try {
    console.log("Upload request received");
    console.log(
      "File:",
      req.file
        ? {
            name: req.file.originalname,
            size: req.file.size,
            mimetype: req.file.mimetype,
          }
        : "No file",
    );
    console.log("User:", req.user ? req.user.id : "No user");

    if (!req.file) {
      res.status(400).json({ error: "PDF file is required" });
      return;
    }

    if (!req.user) {
      res.status(401).json({ error: "Unauthorized" });
      return;
    }

    // Get start date from request body or default to today (start of current week)
    const startDateStr = req.body.start_date;
    let startDate: Date;

    if (startDateStr) {
      startDate = new Date(startDateStr);
    } else {
      // Default to the Monday of the current week (or today if it's Monday)
      startDate = new Date();
      const dayOfWeek = startDate.getDay(); // 0 = Sunday, 1 = Monday, etc.
      // Calculate days to subtract to get to Monday
      const daysToSubtract = dayOfWeek === 0 ? 6 : dayOfWeek - 1;
      startDate.setDate(startDate.getDate() - daysToSubtract);
      startDate.setHours(0, 0, 0, 0);
    }

    const result = await mealService.processMenuPDF(
      req.file.buffer,
      req.user.id,
      startDate,
      req.file.originalname,
    );

    res.status(200).json({
      message:
        "Menu PDF processed successfully. Menu will be visible for 7 days.",
      created: result.created,
      updated: result.skipped,
      cleaned_up: result.cleanedUp,
      start_date: startDate.toISOString().split("T")[0],
      valid_until: new Date(startDate.getTime() + 7 * 24 * 60 * 60 * 1000)
        .toISOString()
        .split("T")[0],
    });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
};

export const updateMealStatus = async (req: Request, res: Response) => {
  try {
    const id = req.params.id as string;
    const validatedData = UpdateMealStatusSchema.parse(req.body);

    const meal = await mealService.updateMealStatus(
      id,
      validatedData.status as "PLANNED" | "SERVING" | "CLOSED",
    );
    if (!meal) {
      res.status(404).json({ error: "Meal not found" });
      return;
    }

    res.status(200).json(meal);
  } catch (error: any) {
    if (error instanceof z.ZodError) {
      res.status(400).json({ error: error.issues });
    } else {
      res.status(400).json({ error: error.message });
    }
  }
};

export const toggleItemAvailability = async (req: Request, res: Response) => {
  try {
    const validatedData = ToggleItemAvailabilitySchema.parse(req.body);

    const meal = await mealService.toggleItemAvailability(
      validatedData.meal_id,
      validatedData.item_name,
      validatedData.is_available,
    );

    if (!meal) {
      res.status(404).json({ error: "Meal or item not found" });
      return;
    }

    res.status(200).json(meal);
  } catch (error: any) {
    if (error instanceof z.ZodError) {
      res.status(400).json({ error: error.issues });
    } else {
      res.status(400).json({ error: error.message });
    }
  }
};

export const getMenuPdf = async (req: Request, res: Response) => {
  try {
    const menuPdf = await mealService.getLatestMenuPdf();

    if (!menuPdf) {
      res.status(404).json({ error: "No menu PDF available" });
      return;
    }

    res.set({
      "Content-Type": menuPdf.content_type,
      "Content-Disposition": `inline; filename="${menuPdf.original_name}"`,
      "Content-Length": menuPdf.data.length,
    });

    res.send(menuPdf.data);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

export const getMenuPdfInfo = async (req: Request, res: Response) => {
  try {
    const menuPdf = await mealService.getLatestMenuPdf();

    if (!menuPdf) {
      res.status(404).json({ error: "No menu PDF available", exists: false });
      return;
    }

    res.status(200).json({
      exists: true,
      filename: menuPdf.original_name,
      uploaded_at: menuPdf.created_at,
      start_date: menuPdf.start_date,
      expires_at: menuPdf.expires_at,
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};
