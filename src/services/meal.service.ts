import Meal, { IMeal } from "../models/meal.model";
import { CreateMealDTO } from "../models/meal.model";
import { parseMenuPDF, ParsedWeeklyMenu } from "../utils/menu-parser";
import MenuPdf, { IMenuPdf } from "../models/menuPdf.model";

export class MealService {
  async createMeal(data: CreateMealDTO, uploadedBy?: string): Promise<IMeal> {
    const dayOfWeek = this.getDayOfWeek(data.meal_date);

    try {
      const meal = await Meal.create({
        ...data,
        day_of_week: dayOfWeek,
        source: "manual",
        uploaded_by: uploadedBy,
      });
      return meal;
    } catch (error: any) {
      if (error.code === 11000) {
        throw new Error(
          `Meal for ${data.type} on ${data.meal_date.toISOString().split("T")[0]} already exists`,
        );
      }
      throw error;
    }
  }

  /**
   * Process uploaded menu PDF and create meals for the week
   * The menu will be stored and visible to students for 7 days
   */
  async processMenuPDF(
    pdfBuffer: Buffer,
    uploadedBy: string,
    startDate: Date,
    originalFilename: string = "menu.pdf",
  ): Promise<{ created: number; skipped: number; cleanedUp: number }> {
    // First, clean up old menus (older than 7 days)
    const cleanedUp = await this.cleanupOldMenus();

    // Store the PDF in database for 7 days
    const expiresAt = new Date(startDate);
    expiresAt.setDate(expiresAt.getDate() + 7);

    // Delete any existing PDFs and store the new one
    await MenuPdf.deleteMany({});
    await MenuPdf.create({
      filename: `menu-${Date.now()}.pdf`,
      original_name: originalFilename,
      data: pdfBuffer,
      content_type: "application/pdf",
      uploaded_by: uploadedBy,
      start_date: startDate,
      expires_at: expiresAt,
    });

    const parsedMenu: ParsedWeeklyMenu = await parseMenuPDF(pdfBuffer);

    let created = 0;
    let skipped = 0;

    const dayOrder = [
      "MONDAY",
      "TUESDAY",
      "WEDNESDAY",
      "THURSDAY",
      "FRIDAY",
      "SATURDAY",
      "SUNDAY",
    ];

    for (const dayMenu of parsedMenu.days) {
      const dayIndex = dayOrder.indexOf(dayMenu.day);
      if (dayIndex === -1) continue;

      // Calculate the date for this day
      const mealDate = new Date(startDate);
      const startDayIndex =
        startDate.getDay() === 0 ? 6 : startDate.getDay() - 1; // Convert to Monday=0
      const daysToAdd = dayIndex - startDayIndex;
      mealDate.setDate(mealDate.getDate() + daysToAdd);

      for (const meal of dayMenu.meals) {
        try {
          await Meal.create({
            meal_date: mealDate,
            day_of_week: dayMenu.day,
            type: meal.type,
            status: "PLANNED",
            items: meal.items.map((item) => ({
              name: item.name,
              is_veg: item.is_veg,
              is_available: true,
            })),
            source: "pdf_upload",
            uploaded_by: uploadedBy,
          });
          created++;
        } catch (error: any) {
          if (error.code === 11000) {
            // Meal already exists, update it
            await Meal.findOneAndUpdate(
              { meal_date: mealDate, type: meal.type },
              {
                items: meal.items.map((item) => ({
                  name: item.name,
                  is_veg: item.is_veg,
                  is_available: true,
                })),
                source: "pdf_upload",
                uploaded_by: uploadedBy,
              },
            );
            skipped++;
          } else {
            throw error;
          }
        }
      }
    }

    return { created, skipped, cleanedUp };
  }

  async getUpcomingMeals(): Promise<IMeal[]> {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const nextWeek = new Date();
    nextWeek.setDate(today.getDate() + 7);

    return await Meal.find({
      meal_date: {
        $gte: today,
        $lte: nextWeek,
      },
    }).sort({ meal_date: 1, type: 1 });
  }

  /**
   * Get weekly menu - meals for 7 days from today
   * This is the uploaded menu that persists for 7 days
   */
  async getWeeklyMenu(): Promise<IMeal[]> {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const sevenDaysLater = new Date(today);
    sevenDaysLater.setDate(today.getDate() + 7);

    return await Meal.find({
      meal_date: {
        $gte: today,
        $lt: sevenDaysLater,
      },
    }).sort({ meal_date: 1, type: 1 });
  }

  async getTodayMeals(): Promise<IMeal[]> {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    return await Meal.find({
      meal_date: {
        $gte: today,
        $lt: tomorrow,
      },
    }).sort({ type: 1 });
  }

  async getMealById(id: string): Promise<IMeal | null> {
    return await Meal.findById(id);
  }

  async updateMealStatus(
    mealId: string,
    status: "PLANNED" | "SERVING" | "CLOSED",
  ): Promise<IMeal | null> {
    return await Meal.findByIdAndUpdate(mealId, { status }, { new: true });
  }

  async toggleItemAvailability(
    mealId: string,
    itemName: string,
    isAvailable: boolean,
  ): Promise<IMeal | null> {
    return await Meal.findOneAndUpdate(
      { _id: mealId, "items.name": itemName },
      { $set: { "items.$.is_available": isAvailable } },
      { new: true },
    );
  }

  /**
   * Clean up old menus - removes meals older than 7 days
   * This should be called periodically (e.g., daily cron job) or when uploading new menu
   */
  async cleanupOldMenus(): Promise<number> {
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    sevenDaysAgo.setHours(0, 0, 0, 0);

    const result = await Meal.deleteMany({
      meal_date: {
        $lt: sevenDaysAgo,
      },
    });

    return result.deletedCount;
  }

  /**
   * Get the latest uploaded menu PDF
   * Returns null if no PDF exists or if it has expired
   */
  async getLatestMenuPdf(): Promise<IMenuPdf | null> {
    const now = new Date();
    return await MenuPdf.findOne({
      expires_at: { $gt: now },
    }).sort({ created_at: -1 });
  }

  private getDayOfWeek(date: Date): string {
    const days = [
      "SUNDAY",
      "MONDAY",
      "TUESDAY",
      "WEDNESDAY",
      "THURSDAY",
      "FRIDAY",
      "SATURDAY",
    ];
    return days[date.getDay()];
  }
}
