import { Request, Response } from "express";
import { AnalyticsService } from "../services/analytics.service";

const analyticsService = new AnalyticsService();

export const getDailyReport = async (req: Request, res: Response) => {
  try {
    const dateStr = req.query.date as string;
    const date = dateStr ? new Date(dateStr) : new Date();

    if (isNaN(date.getTime())) {
      res.status(400).json({ error: "Invalid date format" });
      return;
    }

    const report = await analyticsService.getDailyStats(date);
    res.status(200).json(report);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

export const getMonthlyReport = async (req: Request, res: Response) => {
  try {
    const month = parseInt(req.query.month as string);
    const year = parseInt(req.query.year as string);

    if (!month || !year) {
      res.status(400).json({ error: "Month and Year required" });
      return;
    }

    if (month < 1 || month > 12) {
      res.status(400).json({ error: "Month must be between 1 and 12" });
      return;
    }

    const report = await analyticsService.getMonthlyStats(month, year);
    res.status(200).json(report);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

export const getDashboardStats = async (req: Request, res: Response) => {
  try {
    const stats = await analyticsService.getDashboardStats();
    res.status(200).json(stats);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};
