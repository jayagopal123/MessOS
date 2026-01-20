import { Router } from "express";
import {
  login,
  register,
  checkUser,
  getProfile,
} from "../controllers/auth.controller";
import { authenticate } from "../middleware/auth.middleware";

const router = Router();

router.post("/register", register);
router.post("/login", login);
router.post("/check-user", checkUser);
router.get("/profile", authenticate, getProfile);

export default router;
