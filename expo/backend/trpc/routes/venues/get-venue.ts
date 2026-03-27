import { TRPCError } from '@trpc/server';
import { z } from 'zod';
import { publicProcedure } from '../../create-context';
import { getVenue } from '../../../db';

export const getVenueRoute = publicProcedure
  .input(z.object({
    venueId: z.string(),
  }))
  .query(async ({ input }) => {
    console.log('getVenue called:', input.venueId);

    try {
      const venue = await getVenue(input.venueId);
      
      if (!venue) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'Venue not found',
        });
      }

      return venue;
    } catch (error) {
      console.error('Failed to get venue:', error);
      if (error instanceof TRPCError) throw error;
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to get venue',
      });
    }
  });
