import { z } from "zod";
import { protectedProcedure } from "../../create-context";
import { getFriendshipById, updateFriendship } from "../../../db";
import { TRPCError } from "@trpc/server";

export const acceptFriendRequestProcedure = protectedProcedure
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
      throw new TRPCError({ code: 'FORBIDDEN', message: 'Only the recipient can accept a friend request' });
    }

    if (friendship.status !== 'pending') {
      throw new TRPCError({ code: 'BAD_REQUEST', message: 'Request is not pending' });
    }

    const updated = await updateFriendship(input.friendshipId, 'accepted');
    console.log('[Friends] Request accepted:', input.friendshipId);

    return updated;
  });
