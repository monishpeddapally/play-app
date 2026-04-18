import { createTRPCRouter } from "./create-context";
import hiRoute from "./routes/example/hi/route";

// NOTE: The Play cricket app uses Supabase directly from the client (phone-OTP
// auth, matches, friends, notifications). The tRPC backend is retained only as
// a placeholder in case we add server-side logic later. All legacy booking /
// venue / slot / payment / karma routes were removed in the MVP cleanup.
export const appRouter = createTRPCRouter({
  example: createTRPCRouter({
    hi: hiRoute,
  }),
});

export type AppRouter = typeof appRouter;
