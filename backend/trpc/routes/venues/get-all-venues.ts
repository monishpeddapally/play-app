import { TRPCError } from '@trpc/server';
import { publicProcedure } from '../../create-context';
import { getAllVenues } from '../../../db';

export const getAllVenuesRoute = publicProcedure
  .query(async () => {
    console.log('getAllVenues called');

    try {
      const venues = await getAllVenues();
      console.log('Found venues:', venues.length);
      return venues;
    } catch (error) {
      console.error('Failed to get all venues:', error);
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to get venues',
      });
    }
  });
