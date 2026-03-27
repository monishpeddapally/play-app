import { z } from "zod";
import { protectedProcedure } from "../../create-context";
import { getUserFriends } from "../../../db";

export const listFriendsProcedure = protectedProcedure
  .input(
    z.object({
      userId: z.string().optional(),
    }).optional()
  )
  .query(async ({ input, ctx }) => {
    const userId = input?.userId || ctx.user.userId;
    const friendships = await getUserFriends(userId);

    // Map to a cleaner format — return the "other" user
    return friendships.map((f: any) => {
      const isRequester = f.requester_id === userId;
      const friend = isRequester ? f.addressee : f.requester;
      return {
        friendshipId: f.id,
        user: friend,
        since: f.updated_at || f.created_at,
      };
    });
  });
