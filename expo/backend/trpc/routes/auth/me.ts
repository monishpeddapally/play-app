import { protectedProcedure } from "../../create-context";
import { TRPCError } from "@trpc/server";
import { getUser } from "@/backend/db";
import * as jose from "jose";

const JWT_SECRET = process.env.JWT_SECRET || "your-secret-key-change-in-production";
const secretKey = new TextEncoder().encode(JWT_SECRET);

export const meProcedure = protectedProcedure.query(async ({ ctx }) => {
  console.log("Get me for user:", ctx.user.email);

  const user = await getUser(ctx.user.userId);

  if (!user) {
    throw new TRPCError({
      code: "NOT_FOUND",
      message: "User not found",
    });
  }

  // Generate a fresh token
  const token = await new jose.SignJWT({
    userId: user.id,
    email: user.email,
    role: user.role,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("30d")
    .sign(secretKey);

  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    stats: user.stats as { games: number; hours: number; level: string },
    token,
  };
});
