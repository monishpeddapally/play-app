import { createTRPCRouter } from "./create-context";
import hiRoute from "./routes/example/hi/route";
import { registerProcedure } from "./routes/auth/register";
import { loginProcedure } from "./routes/auth/login";
import { meProcedure } from "./routes/auth/me";
import { createPaymentIntentProcedure } from "./routes/payments/create-payment-intent";
import { getPublishableKeyProcedure } from "./routes/payments/get-publishable-key";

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
  }),
});

export type AppRouter = typeof appRouter;
