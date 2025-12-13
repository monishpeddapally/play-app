import { protectedProcedure } from "../../create-context";
import { TRPCError } from "@trpc/server";
import { connectDB } from "@/backend/db";

export const meProcedure = protectedProcedure.query(async ({ ctx }) => {
  console.log("Get me for user:", ctx.user.email);

  const db = await connectDB();
  const result = await db.query<any[][]>(
    "SELECT * FROM users WHERE email = $email",
    { email: ctx.user.email }
  );

  const users = result[0];
  if (!users || !Array.isArray(users) || users.length === 0) {
    throw new TRPCError({
      code: "NOT_FOUND",
      message: "User not found",
    });
  }

  const user = users[0];

  return {
    id: String(user.id),
    name: String(user.name),
    email: String(user.email),
    stats: user.stats as { games: number; hours: number; level: string },
  };
});
