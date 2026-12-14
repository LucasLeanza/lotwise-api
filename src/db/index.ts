import { drizzle } from "drizzle-orm/node-postgres";
import { error } from "node:console";
import { Pool } from "pg";

const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
  throw new Error("DATABASE_URL is not set");
}

export const pool = new Pool({
  connectionString: databaseUrl,
  connectionTimeoutMillis: 5000,
});

pool.on("error", (error) => {
  console.error("Unexpected database error: ", error.message);
});

export const db = drizzle({ client: pool, casing: "snake_case" });