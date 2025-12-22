import { z } from "zod";
import { publicProcedure } from "../../create-context";
import { TRPCError } from "@trpc/server";
import { registerUser } from "@/backend/auth";
import * as jose from "jose";

const JWT_SECRET = process.env.JWT_SECRET || "your-secret-key-change-in-production";
const secretKey = new TextEncoder().encode(JWT_SECRET);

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

    try {
      const user = await registerUser(input.name, input.email, input.password);

      console.log("User registered:", input.email, "Role:", user.role);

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
      console.error("Registration error:", error);

      if (error.message === "User already exists") {
        throw new TRPCError({
          code: "CONFLICT",
          message: "User already exists",
        });
      }

      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message: error.message || "Registration failed",
      });
    }
  });
