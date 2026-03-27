import { z } from "zod";
import { protectedProcedure } from "../../create-context";
import { createBooking } from "../../../db";

export const createBookingProcedure = protectedProcedure
  .input(
    z.object({
      venue_id: z.string(),
      venueName: z.string(),
      sport: z.string(),
      date: z.string(),
      time: z.string(),
      price: z.number(),
      totalSlots: z.number(),
      paymentIntentId: z.string().optional(),
    })
  )
  .mutation(async ({ input, ctx }) => {
    console.log('[Booking] Creating booking:', input);

    const booking = await createBooking({
      user_id: ctx.user.userId,
      venue_id: input.venue_id,
      activity: input.sport,
      date: input.date,
      time: input.time,
      players: input.totalSlots,
      status: 'upcoming',
    });

    console.log('[Booking] Booking created in database:', booking);

    return {
      id: booking.id,
      userId: ctx.user.userId,
      venueId: input.venue_id,
      venueName: input.venueName,
      sport: input.sport,
      date: input.date,
      time: input.time,
      price: input.price,
      totalSlots: input.totalSlots,
      status: 'upcoming',
      paymentIntentId: input.paymentIntentId,
      paymentStatus: 'succeeded',
    };
  });
