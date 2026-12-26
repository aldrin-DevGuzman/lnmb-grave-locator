import { eq } from "drizzle-orm";
import { getDb } from "../src/db";
import { user } from "../src/db/schema";

async function main() {
  const [email, role = "admin"] = process.argv.slice(2);
  if (!email || !["visitor", "caretaker", "admin"].includes(role)) throw new Error("Usage: npm run set-role -- <email> [visitor|caretaker|admin]");
  const rows = await (await getDb()).update(user).set({ role }).where(eq(user.email, email.toLowerCase())).returning({ id: user.id });
  if (!rows.length) throw new Error("No account uses that email. Register in the app first.");
  console.log(`Role set to ${role}`);
}
main().then(() => process.exit(0), (error) => { console.error(error.message); process.exit(1); });
