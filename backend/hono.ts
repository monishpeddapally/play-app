import { Hono } from "hono";
import { trpcServer } from "@hono/trpc-server";
import { cors } from "hono/cors";
import { appRouter } from "./trpc/app-router";
import { createContext } from "./trpc/create-context";
import { initializeDB } from "./db";

const app = new Hono();

let dbInitialized = false;

app.use("*", cors());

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
    endpoint: "/api/trpc",
    router: appRouter,
    createContext,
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
