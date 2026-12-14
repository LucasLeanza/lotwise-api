import express, { type Request, type Response, type NextFunction } from "express";
import { sql } from "drizzle-orm";
import { db } from "./db/index.js";

export const app = express();

app.use(express.json());

app.get("/health", async (_req, res) => {
  try {
    await db.execute(sql`select 1`);
    res.json({ status: "ok", database: "connected" });
  } catch {
    res.status(503).json({ status: "error", database: "disconnected" });
  }
});

app.use((error: unknown, _req: Request, res: Response, _next: NextFunction) => {
  console.error(error);
  res.status(500).json({ error: "Internal server error" });
});