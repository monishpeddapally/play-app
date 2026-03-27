import { FetchCreateContextFnOptions } from "@trpc/server/adapters/fetch";
import { initTRPC, TRPCError } from "@trpc/server";
import superjson from "superjson";
import * as jose from "jose";

const JWT_SECRET = process.env.JWT_SECRET || "your-secret-key-change-in-production";
const secretKey = new TextEncoder().encode(JWT_SECRET);

interface JWTPayload {
  userId: string;
  email: string;
  role?: string;
}

export const createContext = async (opts: FetchCreateContextFnOptions) => {
  const authHeader = opts.req.headers.get("authorization");
  let user: JWTPayload | null = null;

  console.log('[Context] Auth header present:', !!authHeader);
  console.log('[Context] Auth header value:', authHeader?.substring(0, 20) + '...');

  if (authHeader?.startsWith("Bearer ")) {
    const token = authHeader.substring(7);
    console.log('[Context] Token length:', token.length);
    try {
      const { payload } = await jose.jwtVerify(token, secretKey);
      user = payload as unknown as JWTPayload;
      console.log('[Context] User authenticated:', user.email, 'Role:', user.role);
    } catch (error: any) {
      console.log('[Context] Token verification failed:', error.message);
    }
  } else {
    console.log('[Context] No Bearer token found in authorization header');
  }

  return {
    req: opts.req,
    user,
  };
};

export type Context = Awaited<ReturnType<typeof createContext>>;

const t = initTRPC.context<Context>().create({
  transformer: superjson,
  errorFormatter({ shape, error }) {
    console.log('tRPC Error:', error.message);
    return {
      ...shape,
      data: {
        ...shape.data,
        zodError: null,
      },
      message: error.message || 'An error occurred',
    };
  },
});

export const createTRPCRouter = t.router;
export const publicProcedure = t.procedure;

export const protectedProcedure = t.procedure.use(async ({ ctx, next }) => {
  if (!ctx.user) {
    throw new TRPCError({
      code: "UNAUTHORIZED",
      message: "Not authenticated",
    });
  }
  return next({
    ctx: {
      ...ctx,
      user: ctx.user,
    },
  });
});
