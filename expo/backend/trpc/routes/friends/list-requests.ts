import { z } from "zod";
import { protectedProcedure } from "../../create-context";
import { getFriendRequests } from "../../../db";

export const listRequestsProcedure = protectedProcedure
  .input(
    z.object({
      type: z.enum(['incoming', 'outgoing']),
    })
  )
  .query(async ({ input, ctx }) => {
    const requests = await getFriendRequests(ctx.user.userId, input.type);

    return requests.map((r: any) => {
      const user = input.type === 'incoming' ? r.requester : r.addressee;
      return {
        id: r.id,
        user,
        status: r.status,
        created_at: r.created_at,
      };
    });
  });
