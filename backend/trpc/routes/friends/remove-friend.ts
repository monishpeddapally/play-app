import { z } from "zod";
import { protectedProcedure } from "../../create-context";
import { getFriendshipById, deleteFriendship } from "../../../db";
import { TRPCError } from "@trpc/server";

export const removeFriendProcedure = protectedProcedure
  .input(
    z.object({
      friendshipId: z.string(),
    })
  )
  .mutation(async ({ input, ctx }) => {
    const friendship = await getFriendshipById(input.friendshipId);

    if (!friendship) {
      throw new TRPCError({ code: 'NOT_FOUND', message: 'Friendship not found' });
    }

    // Either party can remove the friendship
    if (friendship.requester_id !== ctx.user.userId && friendship.addressee_id !== ctx.user.userId) {
      throw new TRPCError({ code: 'FORBIDDEN', message: 'Not part of this friendship' });
    }

    await deleteFriendship(input.friendshipId);
    console.log('[Friends] Friendship removed:', input.friendshipId);

    return { success: true };
  });
