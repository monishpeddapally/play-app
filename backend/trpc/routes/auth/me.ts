import { protectedProcedure } from "../../create-context";
import { TRPCError } from "@trpc/server";
import { getUser } from "@/backend/db";

export const meProcedure = protectedProcedure.query(async ({ ctx }) => {
  console.log("Get me for user:", ctx.user.email);

  const user = await getUser(ctx.user.userId);

  if (!user) {
    throw new TRPCError({
      code: "NOT_FOUND",
      message: "User not found",
    });
  }

  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    stats: user.stats as { games: number; hours: number; level: string },
  };
});
