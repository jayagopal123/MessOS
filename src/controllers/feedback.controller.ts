import { Request, Response } from "express";
import { FeedbackService } from "../services/feedback.service";
import { SubmitFeedbackSchema } from "../models/feedback.model";
import { z } from "zod";

const feedbackService = new FeedbackService();

export const submitFeedback = async (req: Request, res: Response) => {
  try {
    const validatedData = SubmitFeedbackSchema.parse(req.body);

    if (!req.user) {
      res.status(401).json({ error: "Unauthorized" });
      return;
    }

    // Any authenticated user can submit feedback
    const result = await feedbackService.submitFeedback(
      req.user.id,
      validatedData,
    );
    res.status(201).json({
      message: "Feedback submitted successfully",
      feedback: result,
    });
  } catch (error: any) {
    if (error instanceof z.ZodError) {
      res.status(400).json({ error: error.issues });
    } else {
      res.status(400).json({ error: error.message });
    }
  }
};

export const getAllFeedback = async (req: Request, res: Response) => {
  try {
    const { startDate, endDate, limit } = req.query;
    const result = await feedbackService.getAllFeedback({
      startDate: startDate as string,
      endDate: endDate as string,
      limit: limit ? parseInt(limit as string) : undefined,
    });
    res.status(200).json(result);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

export const getMealFeedback = async (req: Request, res: Response) => {
  try {
    const { mealId } = req.params;
    const result = await feedbackService.getFeedbackForMeal(mealId as string);
    res.status(200).json(result);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

export const getFeedbackSummary = async (req: Request, res: Response) => {
  try {
    const { mealId } = req.params;
    const summary = await feedbackService.getFeedbackSummary(mealId as string);
    res.status(200).json(summary);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

export const getRecentFeedbackTrends = async (req: Request, res: Response) => {
  try {
    const days = parseInt(req.query.days as string) || 7;
    const trends = await feedbackService.getFeedbackTrends(days);
    res.status(200).json(trends);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};
