import { z } from "zod";
import { publicProcedure } from "../../create-context";
import { getGamesFiltered, getAllVenues, getUser } from "../../../db";

export const getGamesProcedure = publicProcedure
  .input(
    z.object({
      venue_id: z.string().optional(),
      sport: z.string().optional(),
      date: z.string().optional(),
      skill_level: z.string().optional(),
      status: z.string().optional(),
    }).optional()
  )
  .query(async ({ input }) => {
    console.log('[Game] Getting games with filters:', input);

    const games = await getGamesFiltered(input ?? undefined);

    // Enrich games with venue info and creator name
    const venues = await getAllVenues();
    const venueMap = new Map(venues.map(v => [v.id, v]));

    const enrichedGames = await Promise.all(
      games.map(async (game: any) => {
        const venue = venueMap.get(game.venue_id);
        let creatorName = 'Unknown';
        try {
          const creator = await getUser(game.creator_id);
          if (creator) creatorName = creator.name || creator.email;
        } catch { /* skip */ }

        return {
          ...game,
          venue_name: venue?.name || 'Unknown Venue',
          venue_location: venue?.location || '',
          venue_image: venue?.image || '',
          creator_name: creatorName,
        };
      })
    );

    console.log('[Game] Found games:', enrichedGames.length);
    return enrichedGames;
  });
