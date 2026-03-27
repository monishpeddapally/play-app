import { z } from "zod";
import { protectedProcedure } from "../../create-context";
import { createGameRecord, addGameParticipant, getVenue } from "../../../db";

export const createGameProcedure = protectedProcedure
  .input(
    z.object({
      venue_id: z.string(),
      sport: z.string(),
      date: z.string(),
      start_time: z.string(),
      end_time: z.string(),
      max_players: z.number().min(2).max(20),
      skill_level: z.enum(['beginner', 'intermediate', 'advanced']),
      price_per_player: z.number().nullable().optional(),
      description: z.string().nullable().optional(),
    })
  )
  .mutation(async ({ input, ctx }) => {
    console.log('[Game] Creating game:', input);

    // Verify venue exists
    const venue = await getVenue(input.venue_id);
    if (!venue) {
      throw new Error('Venue not found');
    }

    // Create the game
    const game = await createGameRecord({
      creator_id: ctx.user.userId,
      venue_id: input.venue_id,
      sport: input.sport,
      date: input.date,
      start_time: input.start_time,
      end_time: input.end_time,
      max_players: input.max_players,
      skill_level: input.skill_level,
      price_per_player: input.price_per_player ?? null,
      description: input.description ?? null,
    });

    // Auto-join the creator as first participant
    await addGameParticipant(game.id, ctx.user.userId);

    console.log('[Game] Game created:', game.id);

    return {
      ...game,
      venue_name: venue.name,
      venue_location: venue.location,
      venue_image: venue.image,
      creator_name: ctx.user.email,
    };
  });
