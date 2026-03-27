import { TRPCError } from '@trpc/server';
import { z } from 'zod';
import { publicProcedure } from '../../create-context';
import { createVenue } from '../../../db';

export const createVenueRoute = publicProcedure
  .input(z.object({
    name: z.string(),
    sport: z.string(),
    location: z.string(),
    distance: z.string(),
    price: z.number(),
    rating: z.number().default(0),
    image: z.string(),
    images: z.array(z.string()),
    amenities: z.array(z.string()),
  }))
  .mutation(async ({ ctx, input }) => {
    console.log('createVenue called:', input.name);

    if (!ctx.user) {
      throw new TRPCError({
        code: 'UNAUTHORIZED',
        message: 'You must be logged in to create a venue',
      });
    }

    try {
      const venue = await createVenue({
        owner_id: ctx.user.userId,
        name: input.name,
        sport: input.sport,
        location: input.location,
        distance: input.distance,
        price: input.price,
        rating: input.rating,
        image: input.image,
        images: input.images,
        amenities: input.amenities,
      });

      console.log('Venue created:', venue.id);
      return venue;
    } catch (error) {
      console.error('Failed to create venue:', error);
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to create venue',
      });
    }
  });
