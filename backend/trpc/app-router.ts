import { createTRPCRouter } from "./create-context";
import hiRoute from "./routes/example/hi/route";
import { registerProcedure } from "./routes/auth/register";
import { loginProcedure } from "./routes/auth/login";
import { meProcedure } from "./routes/auth/me";
import { createOrderProcedure } from "./routes/paypal/create-order";
import { captureOrderProcedure } from "./routes/paypal/capture-order";
import { refundProcedure } from "./routes/paypal/refund";

export const appRouter = createTRPCRouter({
  example: createTRPCRouter({
    hi: hiRoute,
  }),
  auth: createTRPCRouter({
    register: registerProcedure,
    login: loginProcedure,
    me: meProcedure,
  }),
  paypal: createTRPCRouter({
    createOrder: createOrderProcedure,
    captureOrder: captureOrderProcedure,
    refund: refundProcedure,
  }),
});

export type AppRouter = typeof appRouter;
