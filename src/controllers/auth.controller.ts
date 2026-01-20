import { Request, Response } from "express";
import { AuthService } from "../services/auth.service";
import { RegisterUserSchema } from "../models/user.model";
import { z } from "zod";

const authService = new AuthService();

export const register = async (req: Request, res: Response) => {
  try {
    // Validate Input - NO role field allowed in registration
    const validatedData = RegisterUserSchema.parse(req.body);

    const result = await authService.register(validatedData);
    res.status(201).json({
      message: "Registration successful",
      user: {
        id: result.user._id,
        full_name: result.user.full_name,
        email: result.user.email,
        role: result.user.role,
      },
      token: result.token,
    });
  } catch (error: any) {
    if (error instanceof z.ZodError) {
      res.status(400).json({ error: error.issues });
    } else if (error.message === "User with this email already exists") {
      res.status(409).json({ error: error.message });
    } else {
      res.status(400).json({ error: error.message });
    }
  }
};

export const login = async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      res.status(400).json({ error: "Email and password required" });
      return;
    }

    const result = await authService.login(email, password);
    res.status(200).json({
      message: "Login successful",
      user: {
        id: result.user._id,
        full_name: result.user.full_name,
        email: result.user.email,
        role: result.user.role,
      },
      token: result.token,
    });
  } catch (error: any) {
    res.status(401).json({ error: error.message });
  }
};

export const checkUser = async (req: Request, res: Response) => {
  try {
    const { email } = req.body;
    if (!email) {
      res.status(400).json({ error: "Email is required" });
      return;
    }

    const result = await authService.checkUserExists(email);
    res.status(200).json(result);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

export const getProfile = async (req: Request, res: Response) => {
  try {
    if (!req.user) {
      res.status(401).json({ error: "Unauthorized" });
      return;
    }

    const user = await authService.getProfile(req.user.id);
    if (!user) {
      res.status(404).json({ error: "User not found" });
      return;
    }

    res.status(200).json({
      id: user._id,
      full_name: user.full_name,
      email: user.email,
      role: user.role,
      roll_number: user.roll_number,
      created_at: user.created_at,
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};
