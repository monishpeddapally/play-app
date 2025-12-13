import { z } from "zod";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { publicProcedure } from "../../create-context";
import { TRPCError } from "@trpc/server";
import { connectDB } from "@/backend/db";

const JWT_SECRET = process.env.JWT_SECRET || "your-secret-key-change-in-production";

export const loginProcedure = publicProcedure
  .input(
    z.object({
      email: z.string().email(),
      password: z.string(),
    })
  )
  .mutation(async ({ input }) => {
    console.log("Login attempt:", input.email);

    const db = await connectDB();

    const result = await db.query<any[][]>(
      "SELECT * FROM users WHERE email = $email",
      { email: input.email }
    );

    const users = result[0];

    if (!users || !Array.isArray(users) || users.length === 0) {
      throw new TRPCError({
        code: "UNAUTHORIZED",
        message: "Invalid email or password",
      });
    }

    const user = users[0];

    const isValidPassword = await bcrypt.compare(input.password, user.password);

    if (!isValidPassword) {
      throw new TRPCError({
        code: "UNAUTHORIZED",
        message: "Invalid email or password",
      });
    }

    console.log("Login successful:", input.email);

    const token = jwt.sign(
      { userId: user.id, email: user.email },
      JWT_SECRET,
      { expiresIn: "30d" }
    );

    return {
      token,
      user: {
        id: String(user.id),
        name: String(user.name),
        email: String(user.email),
        stats: user.stats as { games: number; hours: number; level: string },
      },
    };
  });
