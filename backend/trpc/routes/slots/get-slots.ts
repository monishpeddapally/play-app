import { TRPCError } from '@trpc/server';
import { z } from 'zod';
import { publicProcedure } from '../../create-context';
import { getSlotsByVenue } from '../../../db';

export const getSlotsRoute = publicProcedure
  .input(z.object({
    venueId: z.string(),
    date: z.string(),
  }))
  .query(async ({ input }) => {
    console.log('getSlots called:', input.venueId, input.date);

    try {
      const slots = await getSlotsByVenue(input.venueId, input.date);
      console.log('Found slots:', slots.length);
      return slots;
    } catch (error) {
      console.error('Failed to get slots:', error);
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to get slots',
      });
    }
  });
