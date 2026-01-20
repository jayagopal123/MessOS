import { Request, Response } from "express";
import { ConsumptionService } from "../services/consumption.service";
import { RecordConsumptionSchema } from "../models/consumption.model";
import { z } from "zod";

const consumptionService = new ConsumptionService();

export const recordConsumption = async (req: Request, res: Response) => {
  try {
    const validatedData = RecordConsumptionSchema.parse(req.body);

    if (!req.user || req.user.role !== "user") {
      res.status(403).json({ error: "Only users can record consumption" });
      return;
    }

    const result = await consumptionService.recordConsumption(
      req.user.id,
      validatedData.meal_id,
      validatedData.meal_item_id,
    );
    res.status(201).json(result);
  } catch (error: any) {
    if (error instanceof z.ZodError) {
      res.status(400).json({ error: error.issues });
    } else {
      res.status(400).json({ error: error.message });
    }
  }
};
