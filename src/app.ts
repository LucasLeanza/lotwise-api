import express from "express";
import { sql } from "drizzle-orm";
import { db } from "./db/index.js";

export const app = express();

app.use(express.json());

app.get("/health", async (_req, res) => {
  await db.execute(sql`select 1`);
  res.json({ status: "ok", database: "connected" });
});
