import { z } from "zod";
import { publicProcedure } from "../../create-context";
import { TRPCError } from "@trpc/server";
import { loginUser } from "@/backend/auth";
import * as jose from "jose";

const JWT_SECRET = process.env.JWT_SECRET || "your-secret-key-change-in-production";
const secretKey = new TextEncoder().encode(JWT_SECRET);

export const loginProcedure = publicProcedure
  .input(
    z.object({
      email: z.string().email(),
      password: z.string(),
    })
  )
  .mutation(async ({ input }) => {
    console.log("Login attempt:", input.email);

    try {
      const user = await loginUser(input.email, input.password);

      console.log("Login successful:", input.email, "Role:", user.role);

      const token = await new jose.SignJWT({
        userId: user.id,
        email: user.email,
        role: user.role,
      })
        .setProtectedHeader({ alg: "HS256" })
        .setIssuedAt()
        .setExpirationTime("30d")
        .sign(secretKey);

      console.log("JWT token created for user:", user.email);

      return {
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
          stats: user.stats,
        },
        token,
      };
    } catch (error: any) {
      console.error("Login error:", error);

      if (error.message === "Invalid email or password") {
        throw new TRPCError({
          code: "UNAUTHORIZED",
          message: "Invalid email or password",
        });
      }

      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message: error.message || "Login failed",
      });
    }
  });
