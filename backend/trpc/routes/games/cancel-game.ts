import { z } from "zod";
import { protectedProcedure } from "../../create-context";
import { getGameRecord, updateGameRecord } from "../../../db";
import { TRPCError } from "@trpc/server";

export const cancelGameProcedure = protectedProcedure
  .input(
    z.object({
      gameId: z.string(),
    })
  )
  .mutation(async ({ input, ctx }) => {
    console.log('[Game] Cancelling game:', input.gameId);

    const game = await getGameRecord(input.gameId);
    if (!game) {
      throw new TRPCError({ code: 'NOT_FOUND', message: 'Game not found' });
    }

    if (game.creator_id !== ctx.user.userId) {
      throw new TRPCError({ code: 'FORBIDDEN', message: 'Only the creator can cancel the game' });
    }

    if (game.status === 'cancelled') {
      throw new TRPCError({ code: 'BAD_REQUEST', message: 'Game is already cancelled' });
    }

    const updatedGame = await updateGameRecord(game.id, {
      status: 'cancelled',
    });

    console.log('[Game] Game cancelled');

    return updatedGame;
  });
