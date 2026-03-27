import { publicProcedure } from "../../create-context";

export const getPublishableKeyProcedure = publicProcedure.query(() => {
  const publishableKey = process.env.EXPO_PUBLIC_STRIPE_PUBLISHABLE_KEY || "";
  
  console.log("Returning publishable key:", publishableKey ? "Key exists" : "No key");
  
  return {
    publishableKey,
  };
});
