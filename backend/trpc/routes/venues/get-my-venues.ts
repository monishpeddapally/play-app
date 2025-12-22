import { TRPCError } from '@trpc/server';
import { publicProcedure } from '../../create-context';
import { getVenuesByOwner, getAllVenues } from '../../../db';

export const getMyVenuesRoute = publicProcedure
  .query(async ({ ctx }) => {
    console.log('getMyVenues called');

    if (!ctx.user) {
      throw new TRPCError({
        code: 'UNAUTHORIZED',
        message: 'You must be logged in to view your venues',
      });
    }

    try {
      if (ctx.user.role === 'super_admin') {
        console.log('User is super admin, returning all venues');
        const venues = await getAllVenues();
        console.log('Found venues:', venues.length);
        return venues;
      }
      
      const venues = await getVenuesByOwner(ctx.user.userId);
      console.log('Found venues:', venues.length);
      return venues;
    } catch (error) {
      console.error('Failed to get venues:', error);
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to get venues',
      });
    }
  });
