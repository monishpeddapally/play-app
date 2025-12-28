import { Hono } from "hono";
import { handle } from "hono/vercel";
import app from "../backend/hono";

export default handle(app);

// Also export named handlers for Vercel serverless
export const GET = handle(app);
export const POST = handle(app);
export const PUT = handle(app);
export const DELETE = handle(app);
export const OPTIONS = handle(app);
