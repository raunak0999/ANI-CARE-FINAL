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
