import { migrate as migrateNeon } from "drizzle-orm/neon-http/migrator";
import { migrate as migrateLocal } from "drizzle-orm/pglite/migrator";
import seed from "../data/seed.json";
import type { Db } from "./index";
import * as schema from "./schema";

/** Applies migrations, then adds any seed rows that are missing. Never overwrites edited rows. */
export async function setup(db: Db) {
  const config = { migrationsFolder: "drizzle" };
  if (process.env.DATABASE_URL) await migrateNeon(db, config);
  else await migrateLocal(db as never, config);
  await db.insert(schema.sections).values(seed.sections).onConflictDoNothing();
  await db.insert(schema.landmarks).values(seed.landmarks).onConflictDoNothing();
  // Seed graves only into an empty table, so a record an admin deleted stays deleted.
  if ((await db.$count(schema.graves)) === 0) await db.insert(schema.graves).values(seed.graves);
}
