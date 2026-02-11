import { protectedProcedure } from "../../create-context";
import { getUserCreatedGames, getUserJoinedGameIds, getGamesFiltered, getAllVenues, getUser } from "../../../db";

export const getMyGamesProcedure = protectedProcedure
  .query(async ({ ctx }) => {
    console.log('[Game] Getting games for user:', ctx.user.userId);

    // Get games user created
    const createdGames = await getUserCreatedGames(ctx.user.userId);

    // Get game IDs user has joined
    const joinedGameIds = await getUserJoinedGameIds(ctx.user.userId);

    // Get all games to filter joined ones (excluding created)
    const allGames = await getGamesFiltered();
    const joinedGames = allGames.filter(
      (g: any) => joinedGameIds.includes(g.id) && g.creator_id !== ctx.user.userId
    );

    // Enrich with venue info
    const venues = await getAllVenues();
    const venueMap = new Map(venues.map(v => [v.id, v]));

    const enrichGame = async (game: any) => {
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
    };

    const enrichedCreated = await Promise.all(createdGames.map(enrichGame));
    const enrichedJoined = await Promise.all(joinedGames.map(enrichGame));

    return {
      created: enrichedCreated,
      joined: enrichedJoined,
    };
  });
