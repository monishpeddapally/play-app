import { z } from "zod";
import { publicProcedure } from "../../create-context";
import { getGameRecord, getVenue, getGameParticipants, getUser } from "../../../db";

export const getGameProcedure = publicProcedure
  .input(
    z.object({
      gameId: z.string(),
    })
  )
  .query(async ({ input, ctx }) => {
    console.log('[Game] Getting game:', input.gameId);

    const game = await getGameRecord(input.gameId);
    if (!game) {
      throw new Error('Game not found');
    }

    const venue = await getVenue(game.venue_id);
    const participants = await getGameParticipants(game.id);

    // Enrich participants with user names
    const enrichedParticipants = await Promise.all(
      participants.map(async (p: any) => {
        let userName = 'Player';
        try {
          const user = await getUser(p.user_id);
          if (user) userName = user.name || user.email;
        } catch { /* skip */ }
        return { ...p, user_name: userName };
      })
    );

    let creatorName = 'Unknown';
    try {
      const creator = await getUser(game.creator_id);
      if (creator) creatorName = creator.name || creator.email;
    } catch { /* skip */ }

    const isJoined = ctx.user
      ? participants.some((p: any) => p.user_id === ctx.user!.userId)
      : false;

    return {
      game: {
        ...game,
        venue_name: venue?.name || 'Unknown Venue',
        venue_location: venue?.location || '',
        venue_image: venue?.image || '',
        creator_name: creatorName,
      },
      participants: enrichedParticipants,
      isJoined,
    };
  });
