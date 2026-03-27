import { protectedProcedure } from "../../create-context";
import { getKarmaSummary, getKarmaHistory } from "../../../db";

export const getMyKarmaProcedure = protectedProcedure
  .query(async ({ ctx }) => {
    const [summary, history] = await Promise.all([
      getKarmaSummary(ctx.user.userId),
      getKarmaHistory(ctx.user.userId, 20),
    ]);

    return {
      summary: summary || {
        user_id: ctx.user.userId,
        total_points: 0,
        current_badge: 'rookie',
        games_played: 0,
        games_hosted: 0,
        bookings_made: 0,
        friends_invited: 0,
      },
      history,
    };
  });
