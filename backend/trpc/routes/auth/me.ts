import { protectedProcedure } from "../../create-context";
import { TRPCError } from "@trpc/server";
import { db } from "@/lib/firebase";
import { doc, getDoc } from "firebase/firestore";

export const meProcedure = protectedProcedure.query(async ({ ctx }) => {
  console.log("Get me for user:", ctx.user.email);

  const userDoc = await getDoc(doc(db, "users", ctx.user.userId));

  if (!userDoc.exists()) {
    throw new TRPCError({
      code: "NOT_FOUND",
      message: "User not found",
    });
  }

  const userData = userDoc.data();

  return {
    id: ctx.user.userId,
    name: userData.name,
    email: userData.email,
    stats: userData.stats as { games: number; hours: number; level: string },
  };
});
