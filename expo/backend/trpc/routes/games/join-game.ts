import { z } from "zod";
import { protectedProcedure } from "../../create-context";
import { getGameRecord, updateGameRecord, addGameParticipant, getGameParticipants } from "../../../db";
import { TRPCError } from "@trpc/server";

export const joinGameProcedure = protectedProcedure
  .input(
    z.object({
      gameId: z.string(),
    })
  )
  .mutation(async ({ input, ctx }) => {
    console.log('[Game] User joining game:', input.gameId, ctx.user.userId);

    const game = await getGameRecord(input.gameId);
    if (!game) {
      throw new TRPCError({ code: 'NOT_FOUND', message: 'Game not found' });
    }

    if (game.status !== 'open') {
      throw new TRPCError({ code: 'BAD_REQUEST', message: 'Game is not open for joining' });
    }

    // Check if already joined
    const participants = await getGameParticipants(game.id);
    const alreadyJoined = participants.some((p: any) => p.user_id === ctx.user.userId);
    if (alreadyJoined) {
      throw new TRPCError({ code: 'CONFLICT', message: 'Already joined this game' });
    }

    if (game.current_players >= game.max_players) {
      throw new TRPCError({ code: 'BAD_REQUEST', message: 'Game is full' });
    }

    // Add participant
    await addGameParticipant(game.id, ctx.user.userId);

    // Update player count
    const newCount = game.current_players + 1;
    const newStatus = newCount >= game.max_players ? 'full' : 'open';

    const updatedGame = await updateGameRecord(game.id, {
      current_players: newCount,
      status: newStatus,
    });

    console.log('[Game] User joined. Players:', newCount, '/', game.max_players);

    return updatedGame;
  });
