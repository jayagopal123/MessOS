import Coupon, {
  ICoupon,
  GenerateStudentCouponDTO,
  GenerateStudentSelfCouponDTO,
  GenerateVisitorCouponDTO,
  GenerateSpecialOccasionCouponsDTO,
  ClaimItemDTO,
} from "../models/coupon.model";
import Meal from "../models/meal.model";
import User from "../models/user.model";
import crypto from "crypto";

export class CouponService {
  private static readonly VALIDITY_MINUTES = 30;

  generateCode(): string {
    return crypto.randomBytes(4).toString("hex").toUpperCase(); // 8 chars
  }

  private getMealWindow(
    mealDate: Date,
    mealType: "BREAKFAST" | "LUNCH" | "DINNER",
  ): { start: Date; end: Date } {
    const start = new Date(mealDate);
    const end = new Date(mealDate);

    if (mealType === "BREAKFAST") {
      start.setHours(7, 0, 0, 0);
      end.setHours(10, 0, 0, 0);
    } else if (mealType === "LUNCH") {
      start.setHours(12, 0, 0, 0);
      end.setHours(15, 0, 0, 0);
    } else {
      start.setHours(19, 0, 0, 0);
      end.setHours(22, 0, 0, 0);
    }

    return { start, end };
  }

  private isWithinMealWindow(
    now: Date,
    mealDate: Date,
    mealType: "BREAKFAST" | "LUNCH" | "DINNER",
  ): boolean {
    const { start, end } = this.getMealWindow(mealDate, mealType);
    return now >= start && now <= end;
  }

  private getMaxValidUntil(coupon: ICoupon): Date {
    const createdAt = new Date(coupon.created_at);
    return new Date(
      createdAt.getTime() + CouponService.VALIDITY_MINUTES * 60 * 1000,
    );
  }

  private async expireIfInvalid(coupon: ICoupon, now: Date): Promise<boolean> {
    const maxValidUntil = this.getMaxValidUntil(coupon);
    const validUntil =
      coupon.expires_at && coupon.expires_at < maxValidUntil
        ? coupon.expires_at
        : maxValidUntil;

    if (now > validUntil && coupon.status === "ACTIVE") {
      coupon.status = "EXPIRED";
      coupon.expires_at = validUntil;
      await coupon.save();
      return true;
    }

    return now > validUntil;
  }

  /**
   * Generate coupon for a student for a specific meal
   * Prevents duplicate coupons for same student + meal
   */
  async generateStudentCoupon(
    generatedBy: string,
    data: GenerateStudentCouponDTO,
  ): Promise<ICoupon> {
    // Check if coupon already exists for this student and meal
    const existing = await Coupon.findOne({
      student_id: data.student_id,
      meal_id: data.meal_id,
      status: { $in: ["ACTIVE", "REDEEMED"] },
    });

    if (existing) {
      throw new Error("Coupon already exists for this student and meal");
    }

    // Get meal details
    const meal = await Meal.findById(data.meal_id);
    if (!meal) {
      throw new Error("Meal not found");
    }

    const now = new Date();
    if (!this.isWithinMealWindow(now, meal.meal_date, meal.type)) {
      throw new Error("Coupon can only be issued during the meal time window");
    }

    const { end } = this.getMealWindow(meal.meal_date, meal.type);
    const maxValidUntil = new Date(
      now.getTime() + CouponService.VALIDITY_MINUTES * 60 * 1000,
    );
    const expiresAt = new Date(
      Math.min(end.getTime(), maxValidUntil.getTime()),
    );

    return await Coupon.create({
      code: this.generateCode(),
      type: "student",
      student_id: data.student_id,
      meal_id: data.meal_id,
      meal_type: meal.type,
      meal_date: meal.meal_date,
      items_claimed: [],
      status: "ACTIVE",
      generated_by: generatedBy,
      expires_at: expiresAt,
    });
  }

  /**
   * Generate coupon for the logged-in student (by meal type + date)
   */
  async generateStudentSelfCoupon(
    studentId: string,
    data: GenerateStudentSelfCouponDTO,
  ): Promise<ICoupon> {
    const selectedDate = new Date(data.date);
    if (Number.isNaN(selectedDate.getTime())) {
      throw new Error("Invalid date");
    }

    const startOfDay = new Date(selectedDate);
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date(selectedDate);
    endOfDay.setHours(23, 59, 59, 999);

    const meal = await Meal.findOne({
      type: data.meal_type,
      meal_date: { $gte: startOfDay, $lte: endOfDay },
    });

    if (!meal) {
      throw new Error("Meal not found for selected date and type");
    }

    return await this.generateStudentCoupon(studentId, {
      student_id: studentId,
      meal_id: meal._id.toString(),
    });
  }

  /**
   * Generate coupon for outside visitor
   */
  async generateVisitorCoupon(
    generatedBy: string,
    data: GenerateVisitorCouponDTO,
  ): Promise<ICoupon> {
    const meal = await Meal.findById(data.meal_id);
    if (!meal) {
      throw new Error("Meal not found");
    }

    const now = new Date();
    if (!this.isWithinMealWindow(now, meal.meal_date, meal.type)) {
      throw new Error("Coupon can only be issued during the meal time window");
    }

    const { end } = this.getMealWindow(meal.meal_date, meal.type);
    const maxValidUntil = new Date(
      now.getTime() + CouponService.VALIDITY_MINUTES * 60 * 1000,
    );
    const expiresAt = new Date(
      Math.min(end.getTime(), maxValidUntil.getTime()),
    );

    return await Coupon.create({
      code: this.generateCode(),
      type: "visitor",
      visitor_name: data.visitor_name,
      meal_id: data.meal_id,
      meal_type: meal.type,
      meal_date: meal.meal_date,
      items_claimed: [],
      status: "ACTIVE",
      generated_by: generatedBy,
      expires_at: expiresAt,
    });
  }

  /**
   * Generate special occasion coupons for multiple students
   */
  async generateSpecialOccasionCoupons(
    generatedBy: string,
    data: GenerateSpecialOccasionCouponsDTO,
  ): Promise<{ created: number; skipped: number }> {
    const meal = await Meal.findById(data.meal_id);
    if (!meal) {
      throw new Error("Meal not found");
    }

    const now = new Date();
    if (!this.isWithinMealWindow(now, meal.meal_date, meal.type)) {
      throw new Error("Coupon can only be issued during the meal time window");
    }

    let studentIds = data.student_ids || [];

    // If no specific students, generate for all users
    if (studentIds.length === 0) {
      const allStudents = await User.find({ role: "user" }).select("_id");
      studentIds = allStudents.map((s) => s._id.toString());
    }

    const { end } = this.getMealWindow(meal.meal_date, meal.type);
    const maxValidUntil = new Date(
      now.getTime() + CouponService.VALIDITY_MINUTES * 60 * 1000,
    );
    const expiresAt = new Date(
      Math.min(end.getTime(), maxValidUntil.getTime()),
    );

    let created = 0;
    let skipped = 0;

    for (const studentId of studentIds) {
      // Check if coupon already exists
      const existing = await Coupon.findOne({
        student_id: studentId,
        meal_id: data.meal_id,
        status: { $in: ["ACTIVE", "REDEEMED"] },
      });

      if (existing) {
        skipped++;
        continue;
      }

      await Coupon.create({
        code: this.generateCode(),
        type: "special_occasion",
        student_id: studentId,
        occasion_name: data.occasion_name,
        meal_id: data.meal_id,
        meal_type: meal.type,
        meal_date: meal.meal_date,
        items_claimed: [],
        status: "ACTIVE",
        generated_by: generatedBy,
        expires_at: expiresAt,
      });
      created++;
    }

    return { created, skipped };
  }

  /**
   * Validate coupon and return details
   */
  async validateCoupon(code: string): Promise<{
    coupon: ICoupon;
    isValidNow: boolean;
    reason?: string;
  } | null> {
    const coupon = await Coupon.findOne({ code })
      .populate("meal_id")
      .populate("student_id", "full_name email");

    if (!coupon) return null;

    const now = new Date();
    const expired = await this.expireIfInvalid(coupon, now);
    if (expired) {
      return { coupon, isValidNow: false, reason: "expired" };
    }

    const withinMealWindow = this.isWithinMealWindow(
      now,
      coupon.meal_date,
      coupon.meal_type,
    );

    if (!withinMealWindow) {
      return { coupon, isValidNow: false, reason: "outside_meal_window" };
    }

    return { coupon, isValidNow: coupon.status === "ACTIVE" };
  }

  /**
   * Claim an item using coupon - prevents multiple servings of same item
   */
  async claimItem(data: ClaimItemDTO, staffId: string): Promise<ICoupon> {
    const coupon = await Coupon.findOne({ code: data.coupon_code });

    if (!coupon) {
      throw new Error("Invalid coupon code");
    }

    const now = new Date();
    const expired = await this.expireIfInvalid(coupon, now);
    if (expired) {
      throw new Error("Coupon has expired");
    }

    if (!this.isWithinMealWindow(now, coupon.meal_date, coupon.meal_type)) {
      throw new Error("Coupon cannot be used outside its meal time window");
    }

    if (coupon.status === "REDEEMED") {
      throw new Error("Coupon has already been fully redeemed");
    }

    // Check if item already claimed
    if (coupon.items_claimed.includes(data.item_name)) {
      throw new Error(
        `Item "${data.item_name}" has already been claimed with this coupon`,
      );
    }

    // Verify item exists in meal
    const meal = await Meal.findById(coupon.meal_id);
    if (!meal) {
      throw new Error("Associated meal not found");
    }

    const itemExists = meal.items.some(
      (item) => item.name === data.item_name && item.is_available,
    );
    if (!itemExists) {
      throw new Error(`Item "${data.item_name}" is not available in this meal`);
    }

    // Claim the item
    coupon.items_claimed.push(data.item_name);

    // Check if all items claimed - mark as redeemed
    const availableItems = meal.items.filter((item) => item.is_available);
    if (coupon.items_claimed.length >= availableItems.length) {
      coupon.status = "REDEEMED";
      coupon.redeemed_at = new Date();
      coupon.redeemed_by_staff = staffId as any;
    }

    await coupon.save();
    return coupon;
  }

  /**
   * Get coupons for a specific user
   */
  async getUserCoupons(userId: string): Promise<ICoupon[]> {
    return await Coupon.find({ student_id: userId })
      .populate("meal_id")
      .sort({ created_at: -1 });
  }

  /**
   * Get all coupons (admin)
   */
  async getAllCoupons(params?: {
    startDate?: string;
    endDate?: string;
    type?: string;
    status?: string;
    limit?: number;
  }): Promise<ICoupon[]> {
    const query: any = {};

    if (params?.startDate || params?.endDate) {
      query.created_at = {};
      if (params.startDate) {
        query.created_at.$gte = new Date(params.startDate);
      }
      if (params.endDate) {
        query.created_at.$lte = new Date(params.endDate);
      }
    }

    if (params?.type) {
      query.type = params.type;
    }

    if (params?.status) {
      query.status = params.status;
    }

    return await Coupon.find(query)
      .populate("meal_id", "meal_date type day_of_week")
      .populate("student_id", "full_name email")
      .sort({ created_at: -1 })
      .limit(params?.limit || 200);
  }

  /**
   * Get coupon statistics for a meal
   */
  async getMealCouponStats(mealId: string): Promise<{
    total: number;
    active: number;
    redeemed: number;
    expired: number;
  }> {
    const stats = await Coupon.aggregate([
      { $match: { meal_id: mealId } },
      {
        $group: {
          _id: "$status",
          count: { $sum: 1 },
        },
      },
    ]);

    const result = { total: 0, active: 0, redeemed: 0, expired: 0 };
    for (const stat of stats) {
      result.total += stat.count;
      if (stat._id === "ACTIVE") result.active = stat.count;
      else if (stat._id === "REDEEMED") result.redeemed = stat.count;
      else if (stat._id === "EXPIRED") result.expired = stat.count;
    }

    return result;
  }
}
