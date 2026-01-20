import Expense, { IExpense } from "../models/expense.model";
import { parseBillPDF, ExtractedExpense } from "../utils/bill-parser";

export class ExpenseService {
  /**
   * Process uploaded bill PDF and extract expense data
   * Manual entry is NOT allowed - only PDF upload
   */
  async processBillPDF(
    pdfBuffer: Buffer,
    uploadedBy: string,
  ): Promise<IExpense> {
    // Extract expense data from PDF
    const extractedData: ExtractedExpense = await parseBillPDF(pdfBuffer);

    // Normalize date to start of day
    const expenseDate = new Date(extractedData.date);
    expenseDate.setHours(0, 0, 0, 0);

    // Check if expense for this date already exists
    const existingExpense = await Expense.findOne({ date: expenseDate });

    if (existingExpense) {
      // Update existing expense
      existingExpense.amount = extractedData.amount;
      existingExpense.vendor = extractedData.vendor;
      existingExpense.items_summary = extractedData.items_summary;
      existingExpense.raw_text = extractedData.raw_text;
      existingExpense.uploaded_by = uploadedBy as any;
      await existingExpense.save();
      return existingExpense;
    }

    // Create new expense entry
    const expense = await Expense.create({
      amount: extractedData.amount,
      date: expenseDate,
      vendor: extractedData.vendor,
      items_summary: extractedData.items_summary,
      source: "pdf_bill",
      uploaded_by: uploadedBy,
      raw_text: extractedData.raw_text,
    });

    return expense;
  }

  async getExpenses(
    startDate?: Date,
    endDate?: Date,
    limit = 30,
  ): Promise<IExpense[]> {
    const query: any = {};

    if (startDate || endDate) {
      query.date = {};
      if (startDate) query.date.$gte = startDate;
      if (endDate) query.date.$lte = endDate;
    }

    return await Expense.find(query)
      .sort({ date: -1 })
      .limit(limit)
      .populate("uploaded_by", "full_name email");
  }

  /**
   * Get expenses for chart visualization (date vs amount)
   */
  async getExpensesForChart(
    days = 30,
  ): Promise<{ date: string; amount: number }[]> {
    const endDate = new Date();
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);

    const expenses = await Expense.find({
      date: { $gte: startDate, $lte: endDate },
    }).sort({ date: 1 });

    return expenses.map((exp) => ({
      date: exp.date.toISOString().split("T")[0],
      amount: exp.amount,
    }));
  }

  /**
   * Get total expenses for a period
   */
  async getTotalExpenses(startDate: Date, endDate: Date): Promise<number> {
    const result = await Expense.aggregate([
      {
        $match: {
          date: { $gte: startDate, $lte: endDate },
        },
      },
      {
        $group: {
          _id: null,
          total: { $sum: "$amount" },
        },
      },
    ]);

    return result.length > 0 ? result[0].total : 0;
  }
}
