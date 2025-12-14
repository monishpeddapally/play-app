import { z } from "zod";
import { publicProcedure } from "../../create-context";
import { TRPCError } from "@trpc/server";
import { auth, db } from "@/lib/firebase";
import { createUserWithEmailAndPassword } from "firebase/auth";
import { doc, setDoc } from "firebase/firestore";

export const registerProcedure = publicProcedure
  .input(
    z.object({
      name: z.string().min(2),
      email: z.string().email(),
      password: z.string().min(6),
    })
  )
  .mutation(async ({ input }) => {
    console.log("Register attempt:", input.email);

    try {
      const userCredential = await createUserWithEmailAndPassword(
        auth,
        input.email,
        input.password
      );

      const user = userCredential.user;

      const userData = {
        name: input.name,
        email: input.email,
        stats: {
          games: 0,
          hours: 0,
          level: "Beginner",
        },
        createdAt: new Date().toISOString(),
      };

      await setDoc(doc(db, "users", user.uid), userData);

      console.log("User registered:", input.email);

      const token = await user.getIdToken();

      return {
        token,
        user: {
          id: user.uid,
          name: userData.name,
          email: userData.email,
          stats: userData.stats,
        },
      };
    } catch (error: any) {
      console.error("Registration error:", error);

      if (error.code === "auth/email-already-in-use") {
        throw new TRPCError({
          code: "CONFLICT",
          message: "User already exists",
        });
      }

      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message: error.message || "Registration failed",
      });
    }
  });
