import { createTRPCRouter } from "./create-context";
import hiRoute from "./routes/example/hi/route";
import { registerProcedure } from "./routes/auth/register";
import { loginProcedure } from "./routes/auth/login";
import { meProcedure } from "./routes/auth/me";
import { createPaymentIntentProcedure } from "./routes/payments/create-payment-intent";
import { getPublishableKeyProcedure } from "./routes/payments/get-publishable-key";
import { createRefundProcedure } from "./routes/payments/create-refund";
import { getMyVenuesRoute } from "./routes/venues/get-my-venues";
import { getAllVenuesRoute } from "./routes/venues/get-all-venues";
import { getVenueRoute } from "./routes/venues/get-venue";
import { createVenueRoute } from "./routes/venues/create-venue";
import { updateVenueRoute } from "./routes/venues/update-venue";
import { getSlotsRoute } from "./routes/slots/get-slots";
import { createSlotRoute } from "./routes/slots/create-slot";
import { bulkCreateSlotsRoute } from "./routes/slots/bulk-create-slots";
import { updateSlotRoute } from "./routes/slots/update-slot";
import { deleteSlotRoute } from "./routes/slots/delete-slot";
import { createBookingProcedure } from "./routes/bookings/create-booking";
import { getMyBookingsProcedure } from "./routes/bookings/get-my-bookings";
import { createGameProcedure } from "./routes/games/create-game";
import { getGamesProcedure } from "./routes/games/get-games";
import { getGameProcedure } from "./routes/games/get-game";
import { joinGameProcedure } from "./routes/games/join-game";
import { leaveGameProcedure } from "./routes/games/leave-game";
import { cancelGameProcedure } from "./routes/games/cancel-game";
import { getMyGamesProcedure } from "./routes/games/get-my-games";

export const appRouter = createTRPCRouter({
  example: createTRPCRouter({
    hi: hiRoute,
  }),
  auth: createTRPCRouter({
    register: registerProcedure,
    login: loginProcedure,
    me: meProcedure,
  }),
  payments: createTRPCRouter({
    createPaymentIntent: createPaymentIntentProcedure,
    getPublishableKey: getPublishableKeyProcedure,
    createRefund: createRefundProcedure,
  }),
  venues: createTRPCRouter({
    getMyVenues: getMyVenuesRoute,
    getAllVenues: getAllVenuesRoute,
    getVenue: getVenueRoute,
    createVenue: createVenueRoute,
    updateVenue: updateVenueRoute,
  }),
  slots: createTRPCRouter({
    getSlots: getSlotsRoute,
    createSlot: createSlotRoute,
    bulkCreateSlots: bulkCreateSlotsRoute,
    updateSlot: updateSlotRoute,
    deleteSlot: deleteSlotRoute,
  }),
  bookings: createTRPCRouter({
    createBooking: createBookingProcedure,
    getMyBookings: getMyBookingsProcedure,
  }),
  games: createTRPCRouter({
    createGame: createGameProcedure,
    getGames: getGamesProcedure,
    getGame: getGameProcedure,
    joinGame: joinGameProcedure,
    leaveGame: leaveGameProcedure,
    cancelGame: cancelGameProcedure,
    getMyGames: getMyGamesProcedure,
  }),
});

export type AppRouter = typeof appRouter;
