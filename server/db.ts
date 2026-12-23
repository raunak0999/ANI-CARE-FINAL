import pg from "pg";
import { drizzle as postgres } from "drizzle-orm/node-postgres";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { PGlite } from "@electric-sql/pglite";
import path from "node:path";

export const dataDir = path.resolve(process.env.ANICARE_DATA_DIR || ".anicare");

export async function connect() {
  if (process.env.DATABASE_URL) {
    const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL, max: 5, connectionTimeoutMillis: 15000 });
    pool.on("error", () => console.error("Idle PostgreSQL connection lost"));
    return { db: postgres(pool), close: () => pool.end() };
  }

  const client = new PGlite(path.join(dataDir, "postgres"));
  const db = drizzle(client);
  await migrate(db, { migrationsFolder: "./migrations" });
  return { db, close: () => client.close() };
}
