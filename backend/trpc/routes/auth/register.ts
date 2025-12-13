import { z } from "zod";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { publicProcedure } from "../../create-context";
import { TRPCError } from "@trpc/server";

const JWT_SECRET = process.env.JWT_SECRET || "your-secret-key-change-in-production";

const users = new Map<string, { id: string; name: string; email: string; password: string; stats: { games: number; hours: number; level: string } }>();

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

    if (users.has(input.email)) {
      throw new TRPCError({
        code: "CONFLICT",
        message: "User already exists",
      });
    }

    const hashedPassword = await bcrypt.hash(input.password, 10);
    const userId = `user_${Date.now()}`;

    const user = {
      id: userId,
      name: input.name,
      email: input.email,
      password: hashedPassword,
      stats: {
        games: 0,
        hours: 0,
        level: "Beginner" as const,
      },
    };

    users.set(input.email, user);
    console.log("User registered:", input.email);

    const token = jwt.sign(
      { userId: user.id, email: user.email },
      JWT_SECRET,
      { expiresIn: "30d" }
    );

    return {
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        stats: user.stats,
      },
    };
  });

export { users };
