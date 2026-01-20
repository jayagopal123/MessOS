import Feedback, {
  SubmitFeedbackDTO,
  IFeedback,
} from "../models/feedback.model";
import Meal from "../models/meal.model";
import { generateFeedbackToken } from "../utils/crypto";

export class FeedbackService {
  async submitFeedback(
    userId: string,
    data: SubmitFeedbackDTO,
  ): Promise<IFeedback> {
    // 1. Generate Deterministic Anonymous Token
    const token = generateFeedbackToken(userId, data.meal_id);

    try {
      const feedback = await Feedback.create({
        feedback_token: token, // This acts as the unique constraint per student-meal
        meal: data.meal_id,
        rating: data.rating,
        comment: data.comment,
        quality_indicators: data.quality_indicators,
      });
      return feedback;
    } catch (error: any) {
      if (error.code === 11000) {
        throw new Error("Feedback already submitted for this meal");
      }
      throw error;
    }
  }

  async getAllFeedback(params?: {
    startDate?: string;
    endDate?: string;
    limit?: number;
  }): Promise<any[]> {
    const query: any = {};

    if (params?.startDate || params?.endDate) {
      query.submitted_at = {};
      if (params.startDate) {
        query.submitted_at.$gte = new Date(params.startDate);
      }
      if (params.endDate) {
        query.submitted_at.$lte = new Date(params.endDate);
      }
    }

    const feedbacks = await Feedback.find(query)
      .populate({
        path: "meal",
        select: "meal_date type day_of_week items",
      })
      .sort({ submitted_at: -1 })
      .limit(params?.limit || 100);

    return feedbacks;
  }

  async getFeedbackForMeal(mealId: string): Promise<IFeedback[]> {
    return await Feedback.find({ meal: mealId }).sort({ submitted_at: -1 });
  }

  /**
   * Get feedback summary for a meal (average rating, total count, rating distribution)
   */
  async getFeedbackSummary(mealId: string): Promise<{
    average_rating: number;
    total_count: number;
    rating_distribution: { [key: number]: number };
    recent_comments: string[];
  }> {
    const feedbacks = await Feedback.find({ meal: mealId });

    if (feedbacks.length === 0) {
      return {
        average_rating: 0,
        total_count: 0,
        rating_distribution: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 },
        recent_comments: [],
      };
    }

    const totalRating = feedbacks.reduce((sum, f) => sum + f.rating, 0);
    const distribution: { [key: number]: number } = {
      1: 0,
      2: 0,
      3: 0,
      4: 0,
      5: 0,
    };

    feedbacks.forEach((f) => {
      distribution[f.rating] = (distribution[f.rating] || 0) + 1;
    });

    const recentComments = feedbacks
      .filter((f) => f.comment)
      .sort((a, b) => b.submitted_at.getTime() - a.submitted_at.getTime())
      .slice(0, 5)
      .map((f) => f.comment as string);

    return {
      average_rating: Math.round((totalRating / feedbacks.length) * 10) / 10,
      total_count: feedbacks.length,
      rating_distribution: distribution,
      recent_comments: recentComments,
    };
  }

  /**
   * Get feedback trends over the past N days
   */
  async getFeedbackTrends(days: number): Promise<
    {
      date: string;
      meal_type: string;
      average_rating: number;
      count: number;
    }[]
  > {
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);
    startDate.setHours(0, 0, 0, 0);

    const meals = await Meal.find({
      meal_date: { $gte: startDate },
    }).select("_id meal_date type");

    const trends = [];

    for (const meal of meals) {
      const summary = await this.getFeedbackSummary(meal._id.toString());
      if (summary.total_count > 0) {
        trends.push({
          date: meal.meal_date.toISOString().split("T")[0],
          meal_type: meal.type,
          average_rating: summary.average_rating,
          count: summary.total_count,
        });
      }
    }

    return trends.sort((a, b) => a.date.localeCompare(b.date));
  }
}
