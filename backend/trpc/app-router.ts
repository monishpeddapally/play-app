import { createTRPCRouter } from "./create-context";
import hiRoute from "./routes/example/hi/route";
import { registerProcedure } from "./routes/auth/register";
import { loginProcedure } from "./routes/auth/login";
import { meProcedure } from "./routes/auth/me";
import { createPaymentIntentProcedure } from "./routes/stripe/create-payment-intent";
import { createCustomerProcedure } from "./routes/stripe/create-customer";
import { savePaymentMethodProcedure } from "./routes/stripe/save-payment-method";
import { getPaymentMethodsProcedure } from "./routes/stripe/get-payment-methods";
import { deletePaymentMethodProcedure } from "./routes/stripe/delete-payment-method";
import { createRefundProcedure } from "./routes/stripe/create-refund";
import { createTransferProcedure } from "./routes/stripe/create-transfer";

export const appRouter = createTRPCRouter({
  example: createTRPCRouter({
    hi: hiRoute,
  }),
  auth: createTRPCRouter({
    register: registerProcedure,
    login: loginProcedure,
    me: meProcedure,
  }),
  stripe: createTRPCRouter({
    createPaymentIntent: createPaymentIntentProcedure,
    createCustomer: createCustomerProcedure,
    savePaymentMethod: savePaymentMethodProcedure,
    getPaymentMethods: getPaymentMethodsProcedure,
    deletePaymentMethod: deletePaymentMethodProcedure,
    createRefund: createRefundProcedure,
    createTransfer: createTransferProcedure,
  }),
});

export type AppRouter = typeof appRouter;
