import mongoose, { Schema, Document } from "mongoose";
import { z } from "zod";

export interface IUser extends Document {
  full_name: string;
  email: string;
  password_hash: string;
  role: "user" | "admin";
  roll_number?: string;
  created_at: Date;
}

const UserSchema: Schema = new Schema({
  full_name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  password_hash: { type: String, required: true },
  role: {
    type: String,
    enum: ["user", "admin"],
    default: "user",
    required: true,
  },
  roll_number: { type: String, unique: true, sparse: true },
  created_at: { type: Date, default: Date.now },
});

// Zod Schemas for Validation
export const UserRoleEnum = z.enum(["user", "admin"]);

// Registration schema - NO role field allowed (always defaults to 'user')
export const RegisterUserSchema = z.object({
  full_name: z.string().min(2, "Name must be at least 2 characters"),
  email: z.string().email("Invalid email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
  roll_number: z.string().optional(),
});

// Admin can create users with specific roles (manual creation)
export const AdminCreateUserSchema = z.object({
  full_name: z.string().min(2),
  email: z.string().email(),
  password: z.string().min(6),
  role: UserRoleEnum,
  roll_number: z.string().optional(),
});

export type RegisterUserDTO = z.infer<typeof RegisterUserSchema>;
export type AdminCreateUserDTO = z.infer<typeof AdminCreateUserSchema>;
export type UserRole = z.infer<typeof UserRoleEnum>;

export default mongoose.model<IUser>("User", UserSchema);
