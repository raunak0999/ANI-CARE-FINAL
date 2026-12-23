import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";

test("hosted setup preserves original pet records across repeated upgrades", async () => {
  const client = new PGlite();
  try {
    await client.exec(`
      CREATE TABLE pet_profiles (
        id serial PRIMARY KEY, name text NOT NULL, age text NOT NULL,
        breed text NOT NULL, size text, created_at timestamp DEFAULT now()
      );
      INSERT INTO pet_profiles(name, age, breed) VALUES ('Milo', 'Adult', 'Beagle');
    `);
    const sql = await readFile("scripts/prepare-postgres.sql", "utf8");
    await client.exec(sql);
    await client.exec(sql);
    const result = await client.query("SELECT name, owner_hash FROM pet_profiles");
    assert.deepEqual(result.rows, [{ name: "Milo", owner_hash: null }]);
  } finally {
    await client.close();
  }
});

test("Supabase setup restricts client roles and preserves backend access", async () => {
  const client = new PGlite();
  try {
    await client.exec(`
      CREATE ROLE anon;
      CREATE ROLE authenticated;
      ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON TABLES TO anon, authenticated;
      CREATE TABLE unrelated (id int);
    `);
    const sql = await readFile("scripts/prepare-postgres.sql", "utf8");
    await client.exec(sql);
    const report = (await client.exec(sql)).at(-1)!;
    assert.equal(report.rows.length, 8);
    assert.ok(report.rows.every((row: any) => row.security_enabled === true));
    await client.exec("INSERT INTO pet_profiles(name, age, breed) VALUES ('Milo', 'Adult', 'Beagle')");
    assert.deepEqual((await client.query("SELECT name FROM pet_profiles")).rows, [{ name: "Milo" }]);
    for (const role of ["anon", "authenticated"]) {
      await client.exec(`SET ROLE ${role}`);
      await client.query("SELECT * FROM unrelated");
      for (const table of ["accounts", "sessions", "pet_profiles", "chat_messages", "reels"]) {
        await assert.rejects(client.query(`SELECT * FROM ${table}`), { code: "42501" });
      }
      await client.exec("RESET ROLE");
    }
  } finally {
    await client.close();
  }
});
