import { neon } from "@neondatabase/serverless";
import { drizzle, type NeonHttpDatabase } from "drizzle-orm/neon-http";
import * as schema from "./schema";

export type Db = NeonHttpDatabase<typeof schema>;

// Kept on globalThis so dev hot reloads don't open the embedded database twice.
const store = globalThis as unknown as { lnmbDb?: Promise<Db> };

async function connect(): Promise<Db> {
  const url = process.env.DATABASE_URL;
  if (url) return drizzle(neon(url), { schema });
  if (process.env.VERCEL) throw new Error("DATABASE_URL is not set");
  // No database configured: use an embedded Postgres in .data/ so the app runs with no accounts.
  const [{ PGlite }, { drizzle: local }, { mkdir }] = await Promise.all([
    import("@electric-sql/pglite"),
    import("drizzle-orm/pglite"),
    import("node:fs/promises"),
  ]);
  const dir = process.env.PGLITE_DIR ?? ".data/pg";
  if (!dir.startsWith("memory://")) await mkdir(dir, { recursive: true });
  return local(new PGlite(dir), { schema }) as unknown as Db;
}

export function getDb() {
  return (store.lnmbDb ??= connect().catch((error) => {
    store.lnmbDb = undefined;
    throw error;
  }));
}
