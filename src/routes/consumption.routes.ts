import { Router } from "express";
import { recordConsumption } from "../controllers/consumption.controller";
import { authenticate } from "../middleware/auth.middleware";

const router = Router();

router.post("/", authenticate, recordConsumption);

export default router;
