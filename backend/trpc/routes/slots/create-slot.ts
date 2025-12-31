import { TRPCError } from '@trpc/server';
import { z } from 'zod';
import { publicProcedure } from '../../create-context';
import { createSlot, getVenue } from '../../../db';

function isSuperAdmin(role?: string): boolean {
  if (!role) return false;
  const normalizedRole = role.trim().toLowerCase();
  return normalizedRole === 'super_admin' || normalizedRole === 'superadmin' || normalizedRole === 'admin';
}

export const createSlotRoute = publicProcedure
  .input(z.object({
    venueId: z.string(),
    date: z.string(),
    start_time: z.string(),
    end_time: z.string(),
    is_available: z.boolean().default(true),
  }))
  .mutation(async ({ ctx, input }) => {
    console.log('createSlot called:', input.venueId, input.start_time);

    if (!ctx.user) {
      throw new TRPCError({
        code: 'UNAUTHORIZED',
        message: 'You must be logged in to create slots',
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
          message: 'You do not have permission to create slots for this venue',
        });
      }

      const slot = await createSlot({
        venue_id: input.venueId,
        date: input.date,
        start_time: input.start_time,
        end_time: input.end_time,
        is_available: input.is_available,
      });

      console.log('Slot created:', slot.id);
      return slot;
    } catch (error) {
      console.error('Failed to create slot:', error);
      if (error instanceof TRPCError) throw error;
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to create slot',
      });
    }
  });
