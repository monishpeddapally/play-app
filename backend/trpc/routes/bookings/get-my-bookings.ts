import { protectedProcedure } from "../../create-context";
import { getUserBookings } from "../../../db";

export const getMyBookingsProcedure = protectedProcedure
  .query(async ({ ctx }) => {
    console.log('[Booking] Fetching bookings for user:', ctx.user.userId);

    const bookings = await getUserBookings(ctx.user.userId);

    console.log('[Booking] Found bookings:', bookings.length);

    return bookings;
  });
