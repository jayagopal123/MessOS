import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { UserRole } from "../models/user.model";

// Extend Express Request interface to include user
declare global {
  namespace Express {
    interface Request {
      user?: {
        id: string;
        role: UserRole;
      };
    }
  }
}

export const authenticate = (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  console.log(`[Auth] ${req.method} ${req.path} - checking auth`);
  const authHeader = req.headers.authorization;
  // Support token in query params for PDF viewing in browser/iframe
  const queryToken = req.query.token as string;

  let token: string | undefined;

  if (authHeader) {
    token = authHeader.split(" ")[1];
  } else if (queryToken) {
    token = queryToken;
  }

  if (!token) {
    console.log("[Auth] No token provided");
    res.status(401).json({ error: "No token provided" });
    return;
  }

  try {
    const decoded = jwt.verify(
      token,
      process.env.JWT_SECRET || "default_secret",
    ) as any;
    req.user = decoded;
    console.log(
      `[Auth] Token valid, user: ${decoded.id}, role: ${decoded.role}`,
    );
    next();
  } catch (error) {
    console.log("[Auth] Invalid token");
    res.status(401).json({ error: "Invalid token" });
  }
};

export const authorize = (roles: UserRole[]) => {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.user) {
      res.status(401).json({ error: "User not authenticated" });
      return;
    }

    if (!roles.includes(req.user.role)) {
      res.status(403).json({ error: "Access denied" });
      return;
    }
    next();
  };
};
