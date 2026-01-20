import Meal from "../models/meal.model";
import Expense from "../models/expense.model";
import Feedback from "../models/feedback.model";
import Coupon from "../models/coupon.model";
import User from "../models/user.model";

export class AnalyticsService {
  async getDailyStats(date: Date) {
    const startOfDay = new Date(date);
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date(date);
    endOfDay.setHours(23, 59, 59, 999);

    // 1. Meals for the day
    const meals = await Meal.find({
      meal_date: { $gte: startOfDay, $lte: endOfDay },
    });

    // 2. Coupon statistics
    const couponStats = await Coupon.aggregate([
      {
        $match: {
          meal_date: { $gte: startOfDay, $lte: endOfDay },
        },
      },
      {
        $group: {
          _id: "$status",
          count: { $sum: 1 },
        },
      },
    ]);

    // 3. Feedback statistics
    const feedbackStats = await Feedback.aggregate([
      {
        $lookup: {
          from: "meals",
          localField: "meal",
          foreignField: "_id",
          as: "mealData",
        },
      },
      { $unwind: "$mealData" },
      {
        $match: {
          "mealData.meal_date": { $gte: startOfDay, $lte: endOfDay },
        },
      },
      {
        $group: {
          _id: null,
          avgRating: { $avg: "$rating" },
          count: { $sum: 1 },
        },
      },
    ]);

    // 4. Expense for the day
    const expense = await Expense.findOne({
      date: { $gte: startOfDay, $lte: endOfDay },
    });

    return {
      date: startOfDay.toISOString().split("T")[0],
      meals: meals.map((m) => ({
        type: m.type,
        status: m.status,
        items_count: m.items.length,
      })),
      coupons: couponStats,
      feedback: feedbackStats[0] || { avgRating: 0, count: 0 },
      expense: expense ? expense.amount : 0,
    };
  }

  async getMonthlyStats(month: number, year: number) {
    const startDate = new Date(year, month - 1, 1);
    const endDate = new Date(year, month, 0, 23, 59, 59, 999);

    // Total meals
    const totalMeals = await Meal.countDocuments({
      meal_date: { $gte: startDate, $lte: endDate },
    });

    // Total expenses
    const expenseAgg = await Expense.aggregate([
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

    // Average feedback rating
    const feedbackAgg = await Feedback.aggregate([
      {
        $lookup: {
          from: "meals",
          localField: "meal",
          foreignField: "_id",
          as: "mealData",
        },
      },
      { $unwind: "$mealData" },
      {
        $match: {
          "mealData.meal_date": { $gte: startDate, $lte: endDate },
        },
      },
      {
        $group: {
          _id: null,
          avgRating: { $avg: "$rating" },
          totalFeedback: { $sum: 1 },
        },
      },
    ]);

    // Coupon statistics
    const couponAgg = await Coupon.aggregate([
      {
        $match: {
          meal_date: { $gte: startDate, $lte: endDate },
        },
      },
      {
        $group: {
          _id: "$status",
          count: { $sum: 1 },
        },
      },
    ]);

    return {
      month,
      year,
      total_meals: totalMeals,
      total_expenses: expenseAgg[0]?.total || 0,
      average_rating: Math.round((feedbackAgg[0]?.avgRating || 0) * 10) / 10,
      total_feedback: feedbackAgg[0]?.totalFeedback || 0,
      coupon_stats: couponAgg,
    };
  }

  async getDashboardStats() {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const thisMonthStart = new Date(today.getFullYear(), today.getMonth(), 1);
    const thisMonthEnd = new Date(
      today.getFullYear(),
      today.getMonth() + 1,
      0,
      23,
      59,
      59,
      999,
    );

    // Total users
    const totalUsers = await User.countDocuments({ role: "user" });

    // Today's meals
    const todayMeals = await Meal.countDocuments({
      meal_date: { $gte: today, $lt: tomorrow },
    });

    // Active coupons today
    const activeCoupons = await Coupon.countDocuments({
      meal_date: { $gte: today, $lt: tomorrow },
      status: "ACTIVE",
    });

    // This month's total expense
    const monthlyExpense = await Expense.aggregate([
      {
        $match: {
          date: { $gte: thisMonthStart, $lte: thisMonthEnd },
        },
      },
      {
        $group: {
          _id: null,
          total: { $sum: "$amount" },
        },
      },
    ]);

    // Average rating this month
    const monthlyRating = await Feedback.aggregate([
      {
        $match: {
          submitted_at: { $gte: thisMonthStart, $lte: thisMonthEnd },
        },
      },
      {
        $group: {
          _id: null,
          avgRating: { $avg: "$rating" },
        },
      },
    ]);

    return {
      total_users: totalUsers,
      today_meals: todayMeals,
      active_coupons_today: activeCoupons,
      monthly_expense: monthlyExpense[0]?.total || 0,
      monthly_avg_rating:
        Math.round((monthlyRating[0]?.avgRating || 0) * 10) / 10,
    };
  }
}
