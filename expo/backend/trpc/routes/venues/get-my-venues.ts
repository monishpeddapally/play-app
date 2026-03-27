import { TRPCError } from '@trpc/server';
import { publicProcedure } from '../../create-context';
import { getVenuesByOwner, getAllVenues, getUser } from '../../../db';

function isSuperAdmin(role?: string): boolean {
  if (!role) return false;
  const normalizedRole = role.trim().toLowerCase();
  return normalizedRole === 'super_admin' || normalizedRole === 'superadmin' || normalizedRole === 'admin';
}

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
      // Get fresh user data from database to check current role
      const freshUser = await getUser(ctx.user.userId);
      const currentRole = freshUser?.role || ctx.user.role;
      
      console.log('getMyVenues - User ID:', ctx.user.userId);
      console.log('getMyVenues - JWT Role:', ctx.user.role);
      console.log('getMyVenues - DB Role:', freshUser?.role);
      console.log('getMyVenues - Using Role:', currentRole);
      
      if (isSuperAdmin(currentRole)) {
        console.log('User is super admin, returning all venues');
        const venues = await getAllVenues();
        console.log('Found venues:', venues.length);
        return venues;
      }
      
      const venues = await getVenuesByOwner(ctx.user.userId);
      console.log('Found venues for owner:', venues.length);
      return venues;
    } catch (error) {
      console.error('Failed to get venues:', error);
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to get venues',
      });
    }
  });
