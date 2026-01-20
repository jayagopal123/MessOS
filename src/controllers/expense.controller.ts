import { Request, Response } from "express";
import { ExpenseService } from "../services/expense.service";
import { ExpenseQuerySchema } from "../models/expense.model";
import { z } from "zod";

const expenseService = new ExpenseService();

/**
 * Upload bill PDF - Admin only
 * Manual expense entry is NOT allowed
 */
export const uploadBillPDF = async (req: Request, res: Response) => {
  try {
    if (!req.file) {
      res.status(400).json({ error: "PDF file is required" });
      return;
    }

    if (!req.user) {
      res.status(401).json({ error: "Unauthorized" });
      return;
    }

    const expense = await expenseService.processBillPDF(
      req.file.buffer,
      req.user.id,
    );

    res.status(200).json({
      message: "Bill PDF processed successfully",
      expense: {
        id: expense._id,
        amount: expense.amount,
        date: expense.date.toISOString().split("T")[0],
        vendor: expense.vendor,
        items_summary: expense.items_summary,
      },
    });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
};

export const getExpenses = async (req: Request, res: Response) => {
  try {
    const query = ExpenseQuerySchema.parse(req.query);

    const startDate = query.start_date ? new Date(query.start_date) : undefined;
    const endDate = query.end_date ? new Date(query.end_date) : undefined;

    const expenses = await expenseService.getExpenses(
      startDate,
      endDate,
      query.limit,
    );
    res.status(200).json(expenses);
  } catch (error: any) {
    if (error instanceof z.ZodError) {
      res.status(400).json({ error: error.issues });
    } else {
      res.status(500).json({ error: error.message });
    }
  }
};

/**
 * Get expenses formatted for chart visualization
 */
export const getExpenseChartData = async (req: Request, res: Response) => {
  try {
    const days = parseInt(req.query.days as string) || 30;
    const chartData = await expenseService.getExpensesForChart(days);
    res.status(200).json(chartData);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

/**
 * Get total expenses for a period
 */
export const getExpenseSummary = async (req: Request, res: Response) => {
  try {
    const { start_date, end_date } = req.query;

    if (!start_date || !end_date) {
      res.status(400).json({ error: "start_date and end_date are required" });
      return;
    }

    const total = await expenseService.getTotalExpenses(
      new Date(start_date as string),
      new Date(end_date as string),
    );

    res.status(200).json({ total, start_date, end_date });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};
