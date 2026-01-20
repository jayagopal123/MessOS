import Consumption, {
  IConsumption,
  RecordConsumptionDTO,
} from "../models/consumption.model";

export class ConsumptionService {
  async recordConsumption(
    studentId: string,
    mealId: string,
    mealItemId: string,
  ): Promise<IConsumption> {
    try {
      // Check for uniqueness: Student + Meal + MealItem
      const existing = await Consumption.findOne({
        student: studentId,
        meal: mealId,
        meal_item_id: mealItemId,
      });

      if (existing) {
        throw new Error("Student has already consumed this item for this meal");
      }

      const consumption = await Consumption.create({
        student: studentId,
        meal: mealId,
        meal_item_id: mealItemId,
      });

      return consumption;
    } catch (error: any) {
      throw error;
    }
  }
}
