import { Hono } from "hono";
import { trpcServer } from "@hono/trpc-server";
import { cors } from "hono/cors";
import { appRouter } from "./trpc/app-router";
import { createContext } from "./trpc/create-context";
import { initializeDB } from "./db";

const app = new Hono();

let dbInitialized = false;

app.use("*", cors({
  origin: "*",
  allowMethods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
  allowHeaders: ["Content-Type", "Authorization"],
}));

app.onError((err, c) => {
  console.error('[Hono] Global error:', err.message);
  c.header('Content-Type', 'application/json');
  return c.json(
    {
      error: {
        message: err.message || 'Internal server error',
      },
    },
    500
  );
});

app.use("*", async (c, next) => {
  if (!dbInitialized) {
    initializeDB()
      .then(() => {
        dbInitialized = true;
        console.log('[Hono] Database initialized');
      })
      .catch((error: any) => {
        console.error('[Hono] DB init error:', error?.message || error);
      });
  }
  return next();
});

app.use(
  "/trpc/*",
  trpcServer({
    endpoint: "/trpc",
    router: appRouter,
    createContext,
    onError({ error, path }) {
      console.error(`[tRPC] Error on ${path}:`, error.message);
    },
  })
);

app.use(
  "/api/trpc/*",
  trpcServer({
    endpoint: "/api/trpc",
    router: appRouter,
    createContext,
    onError({ error, path }) {
      console.error(`[tRPC] Error on ${path}:`, error.message);
    },
  })
);

app.get("/", (c) => {
  return c.json({ status: "ok", message: "API is running", dbInitialized });
});

app.get("/init", async (c) => {
  try {
    await initializeDB();
    dbInitialized = true;
    return c.json({ status: "ok", message: "Database initialized" });
  } catch (error: any) {
    return c.json({ status: "error", message: error.message }, 500);
  }
});

export default app;
