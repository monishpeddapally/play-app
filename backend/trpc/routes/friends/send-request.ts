import { z } from "zod";
import { protectedProcedure } from "../../create-context";
import { createFriendship, getFriendship } from "../../../db";
import { TRPCError } from "@trpc/server";

export const sendFriendRequestProcedure = protectedProcedure
  .input(
    z.object({
      addresseeId: z.string(),
    })
  )
  .mutation(async ({ input, ctx }) => {
    const userId = ctx.user.userId;

    if (userId === input.addresseeId) {
      throw new TRPCError({ code: 'BAD_REQUEST', message: 'Cannot send friend request to yourself' });
    }

    // Check if friendship already exists
    const existing = await getFriendship(userId, input.addresseeId);
    if (existing) {
      if (existing.status === 'accepted') {
        throw new TRPCError({ code: 'CONFLICT', message: 'Already friends' });
      }
      if (existing.status === 'pending') {
        throw new TRPCError({ code: 'CONFLICT', message: 'Friend request already pending' });
      }
      if (existing.status === 'blocked') {
        throw new TRPCError({ code: 'FORBIDDEN', message: 'Cannot send friend request' });
      }
    }

    const friendship = await createFriendship(userId, input.addresseeId);
    console.log('[Friends] Request sent from', userId, 'to', input.addresseeId);

    return friendship;
  });
