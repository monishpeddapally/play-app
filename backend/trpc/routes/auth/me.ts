import { protectedProcedure } from "../../create-context";
import { users } from "./register";
import { TRPCError } from "@trpc/server";

export const meProcedure = protectedProcedure.query(async ({ ctx }) => {
  console.log("Get me for user:", ctx.user.email);

  const user = users.get(ctx.user.email);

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
    stats: user.stats,
  };
});
