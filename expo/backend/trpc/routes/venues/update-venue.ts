import { TRPCError } from '@trpc/server';
import { z } from 'zod';
import { publicProcedure } from '../../create-context';
import { updateVenue, getVenue } from '../../../db';

export const updateVenueRoute = publicProcedure
  .input(z.object({
    venueId: z.string(),
    name: z.string().optional(),
    sport: z.string().optional(),
    location: z.string().optional(),
    distance: z.string().optional(),
    price: z.number().optional(),
    rating: z.number().optional(),
    image: z.string().optional(),
    images: z.array(z.string()).optional(),
    amenities: z.array(z.string()).optional(),
  }))
  .mutation(async ({ ctx, input }) => {
    console.log('updateVenue called:', input.venueId);

    if (!ctx.user) {
      throw new TRPCError({
        code: 'UNAUTHORIZED',
        message: 'You must be logged in to update a venue',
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

      if (venue.owner_id !== ctx.user.userId) {
        throw new TRPCError({
          code: 'FORBIDDEN',
          message: 'You do not have permission to update this venue',
        });
      }

      const { venueId, ...updateData } = input;
      const updatedVenue = await updateVenue(venueId, updateData);

      console.log('Venue updated:', updatedVenue.id);
      return updatedVenue;
    } catch (error) {
      console.error('Failed to update venue:', error);
      if (error instanceof TRPCError) throw error;
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to update venue',
      });
    }
  });
