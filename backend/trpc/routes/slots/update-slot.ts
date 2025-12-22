import { TRPCError } from '@trpc/server';
import { z } from 'zod';
import { publicProcedure } from '../../create-context';
import { updateSlot, getVenue } from '../../../db';

export const updateSlotRoute = publicProcedure
  .input(z.object({
    slotId: z.string(),
    venueId: z.string(),
    time: z.string().optional(),
    available: z.boolean().optional(),
  }))
  .mutation(async ({ ctx, input }) => {
    console.log('updateSlot called:', input.slotId);

    if (!ctx.user) {
      throw new TRPCError({
        code: 'UNAUTHORIZED',
        message: 'You must be logged in to update slots',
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

      if (venue.owner_id !== ctx.user.userId && ctx.user.role !== 'super_admin') {
        throw new TRPCError({
          code: 'FORBIDDEN',
          message: 'You do not have permission to update slots for this venue',
        });
      }

      const { slotId, venueId, ...updateData } = input;
      const updatedSlot = await updateSlot(slotId, updateData);

      console.log('Slot updated:', updatedSlot.id);
      return updatedSlot;
    } catch (error) {
      console.error('Failed to update slot:', error);
      if (error instanceof TRPCError) throw error;
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to update slot',
      });
    }
  });
