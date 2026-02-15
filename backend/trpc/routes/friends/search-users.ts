import { z } from "zod";
import { protectedProcedure } from "../../create-context";
import { searchUsers } from "../../../db";

export const searchUsersProcedure = protectedProcedure
  .input(
    z.object({
      query: z.string().min(1).max(100),
    })
  )
  .query(async ({ input, ctx }) => {
    const users = await searchUsers(input.query, ctx.user.userId);
    return users;
  });
