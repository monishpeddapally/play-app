import { TRPCError } from '@trpc/server';
import { z } from 'zod';
import { publicProcedure } from '../../create-context';
import { deleteSlot, getVenue } from '../../../db';

function isSuperAdmin(role?: string): boolean {
  if (!role) return false;
  const normalizedRole = role.trim().toLowerCase();
  return normalizedRole === 'super_admin' || normalizedRole === 'superadmin' || normalizedRole === 'admin';
}

export const deleteSlotRoute = publicProcedure
  .input(z.object({
    slotId: z.string(),
    venueId: z.string(),
  }))
  .mutation(async ({ ctx, input }) => {
    console.log('deleteSlot called:', input.slotId);

    if (!ctx.user) {
      throw new TRPCError({
        code: 'UNAUTHORIZED',
        message: 'You must be logged in to delete slots',
      });
    }

    try {
      const venue = await getVenue(input.venueId);
      
      if (!venue) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'Venue not found',
        });
      }

      if (venue.owner_id !== ctx.user.userId && !isSuperAdmin(ctx.user.role)) {
        throw new TRPCError({
          code: 'FORBIDDEN',
          message: 'You do not have permission to delete slots for this venue',
        });
      }

      await deleteSlot(input.slotId);

      console.log('Slot deleted:', input.slotId);
      return { success: true };
    } catch (error) {
      console.error('Failed to delete slot:', error);
      if (error instanceof TRPCError) throw error;
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to delete slot',
      });
    }
  });
