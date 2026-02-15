import { z } from "zod";
import { protectedProcedure } from "../../create-context";
import { addKarmaPoints } from "../../../db";

export const awardPointsProcedure = protectedProcedure
  .input(
    z.object({
      action: z.string(),
      points: z.number().int().positive(),
      referenceId: z.string().optional(),
      referenceType: z.string().optional(),
    })
  )
  .mutation(async ({ input, ctx }) => {
    console.log('[Karma] Awarding', input.points, 'points to', ctx.user.userId, 'for', input.action);

    const result = await addKarmaPoints(
      ctx.user.userId,
      input.points,
      input.action,
      input.referenceId,
      input.referenceType,
    );

    return result;
  });
