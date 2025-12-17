import { Hono } from "hono";
import { trpcServer } from "@hono/trpc-server";
import { cors } from "hono/cors";
import { appRouter } from "./trpc/app-router";
import { createContext } from "./trpc/create-context";
import { initializeDB } from "./db";

const app = new Hono();

let dbInitialized = false;

app.use("*", cors());

app.onError((err, c) => {
  console.error('Hono global error:', err.message);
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
    try {
      await initializeDB();
      dbInitialized = true;
      console.log('Database initialized on first request');
    } catch (error) {
      console.error('DB init error:', error);
    }
  }
  return next();
});

app.use(
  "/trpc/*",
  trpcServer({
    router: appRouter,
    createContext,
    onError({ error, path }) {
      console.error(`tRPC error on ${path}:`, error.message);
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
