import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import User, { IUser, RegisterUserDTO } from "../models/user.model";

export class AuthService {
  private saltRounds = 10;

  // Public registration - ALWAYS creates a 'user' role (never trust frontend for role)
  async register(
    data: RegisterUserDTO,
  ): Promise<{ user: IUser; token: string }> {
    // 1. Check if email exists
    const existingUser = await User.findOne({ email: data.email });
    if (existingUser) {
      throw new Error("User with this email already exists");
    }

    // 2. Hash password
    const hashedPassword = await bcrypt.hash(data.password, this.saltRounds);

    // 3. Create User in DB - ALWAYS as 'user' role
    const userToCreate = {
      full_name: data.full_name,
      email: data.email,
      password_hash: hashedPassword,
      role: "user" as const, // CRITICAL: Always 'user', never from request
      roll_number: data.roll_number,
    };

    const newUser = await User.create(userToCreate);
    const token = this.generateToken(newUser);

    return { user: newUser, token };
  }

  async login(
    email: string,
    password: string,
  ): Promise<{ user: IUser; token: string }> {
    const user = await User.findOne({ email });
    if (!user) {
      throw new Error("Invalid credentials");
    }

    const isMatch = await bcrypt.compare(password, user.password_hash);
    if (!isMatch) {
      throw new Error("Invalid credentials");
    }

    const token = this.generateToken(user);
    return { user, token };
  }

  private generateToken(user: IUser): string {
    return jwt.sign(
      { id: user._id, role: user.role },
      process.env.JWT_SECRET || "default_secret",
      { expiresIn: "1d" },
    );
  }

  async checkUserExists(
    email: string,
  ): Promise<{ exists: boolean; name?: string }> {
    const user = await User.findOne({ email });
    if (user) {
      return { exists: true, name: user.full_name };
    }
    return { exists: false };
  }

  // Get current user profile
  async getProfile(userId: string): Promise<IUser | null> {
    return User.findById(userId).select("-password_hash");
  }
}
