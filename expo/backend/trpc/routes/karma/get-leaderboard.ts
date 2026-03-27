import { z } from "zod";
import { publicProcedure } from "../../create-context";
import { getKarmaLeaderboard } from "../../../db";

export const getLeaderboardProcedure = publicProcedure
  .input(
    z.object({
      limit: z.number().int().min(1).max(100).optional().default(20),
    }).optional()
  )
  .query(async ({ input }) => {
    const limit = input?.limit ?? 20;
    const leaderboard = await getKarmaLeaderboard(limit);

    return leaderboard.map((entry: any, index: number) => ({
      rank: index + 1,
      userId: entry.user_id,
      userName: entry.user?.name || 'Unknown',
      userEmail: entry.user?.email,
      totalPoints: entry.total_points,
      currentBadge: entry.current_badge,
      gamesPlayed: entry.games_played,
    }));
  });
