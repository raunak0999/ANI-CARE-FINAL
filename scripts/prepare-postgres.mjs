import { readFile } from "node:fs/promises";
import pg from "pg";

const connectionString = process.env.DATABASE_URL;
if (!connectionString) throw new Error("Set DATABASE_URL to the target AniCare database first.");
const client = new pg.Client({ connectionString, connectionTimeoutMillis: 15000 });
try {
  const sql = await readFile(new URL("./prepare-postgres.sql", import.meta.url), "utf8");
  await client.connect();
  await client.query(sql);
  console.log("AniCare database prepared.");
} catch (error) {
  // A closed connection rolls back any uncommitted transaction.
  console.error("Database preparation failed. Check the target schema and permissions.", error.code);
  process.exitCode = 1;
} finally {
  await client.end();
}
