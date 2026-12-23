import { Pool, neonConfig } from "@neondatabase/serverless";
import { drizzle as neon } from "drizzle-orm/neon-serverless";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { PGlite } from "@electric-sql/pglite";
import ws from "ws";
import path from "node:path";

export const dataDir = path.resolve(process.env.ANICARE_DATA_DIR || ".anicare");

export async function connect() {
  if (process.env.DATABASE_URL) {
    neonConfig.webSocketConstructor = ws;
    const pool = new Pool({ connectionString: process.env.DATABASE_URL });
    return { db: neon(pool), close: () => pool.end() };
  }

  const client = new PGlite(path.join(dataDir, "postgres"));
  const db = drizzle(client);
  await migrate(db, { migrationsFolder: "./migrations" });
  return { db, close: () => client.close() };
}
