import { TRPCError } from '@trpc/server';
import { z } from 'zod';
import { publicProcedure } from '../../create-context';
import { bulkCreateSlots, getVenue } from '../../../db';

function isSuperAdmin(role?: string): boolean {
  if (!role) return false;
  const normalizedRole = role.trim().toLowerCase();
  return normalizedRole === 'super_admin' || normalizedRole === 'superadmin' || normalizedRole === 'admin';
}

export const bulkCreateSlotsRoute = publicProcedure
  .input(z.object({
    venueId: z.string(),
    date: z.string(),
    sport: z.string().optional(),
    slots: z.array(z.object({
      start_time: z.string(),
      end_time: z.string(),
      is_available: z.boolean().default(true),
    })),
  }))
  .mutation(async ({ ctx, input }) => {
    console.log('bulkCreateSlots called:', input.venueId, input.slots.length);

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

      const slotsData = input.slots.map(slot => ({
        venue_id: input.venueId,
        date: input.date,
        start_time: slot.start_time,
        end_time: slot.end_time,
        is_available: slot.is_available,
        ...(input.sport ? { sport: input.sport } : {}),
      }));

      const createdSlots = await bulkCreateSlots(slotsData);

      console.log('Slots created:', createdSlots.length);
      return createdSlots;
    } catch (error) {
      console.error('Failed to bulk create slots:', error);
      if (error instanceof TRPCError) throw error;
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to create slots',
      });
    }
  });
