import { z } from "zod";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { publicProcedure } from "../../create-context";
import { TRPCError } from "@trpc/server";
import { connectDB } from "@/backend/db";

const JWT_SECRET = process.env.JWT_SECRET || "your-secret-key-change-in-production";

export const registerProcedure = publicProcedure
  .input(
    z.object({
      name: z.string().min(2),
      email: z.string().email(),
      password: z.string().min(6),
    })
  )
  .mutation(async ({ input }) => {
    console.log("Register attempt:", input.email);

    const db = await connectDB();

    const existingUsers = await db.query<any[][]>(
      "SELECT * FROM users WHERE email = $email",
      { email: input.email }
    );

    const firstResult = existingUsers[0];
    if (firstResult && Array.isArray(firstResult) && firstResult.length > 0) {
      throw new TRPCError({
        code: "CONFLICT",
        message: "User already exists",
      });
    }

    const hashedPassword = await bcrypt.hash(input.password, 10);

    const [created] = await db.create("users", {
      name: input.name,
      email: input.email,
      password: hashedPassword,
      stats: {
        games: 0,
        hours: 0,
        level: "Beginner",
      },
    });

    console.log("User registered:", input.email);

    const token = jwt.sign(
      { userId: created.id, email: created.email },
      JWT_SECRET,
      { expiresIn: "30d" }
    );

    return {
      token,
      user: {
        id: String(created.id),
        name: String(created.name),
        email: String(created.email),
        stats: created.stats as { games: number; hours: number; level: string },
      },
    };
  });
