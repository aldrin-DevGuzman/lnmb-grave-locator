import { getDb } from "../src/db";
import { setup } from "../src/db/setup";

async function main() {
  await setup(await getDb());
  console.log(`Database ready (${process.env.DATABASE_URL ? "Neon" : "local, .data/pg"})`);
}
main().then(() => process.exit(0), (error) => { console.error(error); process.exit(1); });
