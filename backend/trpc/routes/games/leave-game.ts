import { z } from "zod";
import { protectedProcedure } from "../../create-context";
import { getGameRecord, updateGameRecord, removeGameParticipant, getGameParticipants } from "../../../db";
import { TRPCError } from "@trpc/server";

export const leaveGameProcedure = protectedProcedure
  .input(
    z.object({
      gameId: z.string(),
    })
  )
  .mutation(async ({ input, ctx }) => {
    console.log('[Game] User leaving game:', input.gameId, ctx.user.userId);

    const game = await getGameRecord(input.gameId);
    if (!game) {
      throw new TRPCError({ code: 'NOT_FOUND', message: 'Game not found' });
    }

    // Check if user is a participant
    const participants = await getGameParticipants(game.id);
    const isParticipant = participants.some((p: any) => p.user_id === ctx.user.userId);
    if (!isParticipant) {
      throw new TRPCError({ code: 'BAD_REQUEST', message: 'Not a participant in this game' });
    }

    // If creator leaves, cancel the game
    if (game.creator_id === ctx.user.userId) {
      await updateGameRecord(game.id, { status: 'cancelled' });
      console.log('[Game] Creator left — game cancelled');
      return { success: true, cancelled: true };
    }

    // Remove participant
    await removeGameParticipant(game.id, ctx.user.userId);

    // Update player count
    const newCount = Math.max(1, game.current_players - 1);
    await updateGameRecord(game.id, {
      current_players: newCount,
      status: 'open',
    });

    console.log('[Game] User left. Players:', newCount, '/', game.max_players);

    return { success: true, cancelled: false };
  });
