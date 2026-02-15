import { z } from "zod";
import { protectedProcedure } from "../../create-context";
import { getFriendshipById, updateFriendship } from "../../../db";
import { TRPCError } from "@trpc/server";

export const declineFriendRequestProcedure = protectedProcedure
  .input(
    z.object({
      friendshipId: z.string(),
    })
  )
  .mutation(async ({ input, ctx }) => {
    const friendship = await getFriendshipById(input.friendshipId);

    if (!friendship) {
      throw new TRPCError({ code: 'NOT_FOUND', message: 'Friend request not found' });
    }

    if (friendship.addressee_id !== ctx.user.userId) {
      throw new TRPCError({ code: 'FORBIDDEN', message: 'Only the recipient can decline a friend request' });
    }

    if (friendship.status !== 'pending') {
      throw new TRPCError({ code: 'BAD_REQUEST', message: 'Request is not pending' });
    }

    const updated = await updateFriendship(input.friendshipId, 'declined');
    console.log('[Friends] Request declined:', input.friendshipId);

    return updated;
  });
