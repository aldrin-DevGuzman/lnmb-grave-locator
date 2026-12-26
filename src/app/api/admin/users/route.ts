import { asc } from "drizzle-orm";
import { getDb } from "@/db";
import { user } from "@/db/schema";
import { handle, requireUser } from "@/lib/api";

export const GET = handle(async (request) => {
  await requireUser(request, "admin");
  const rows = await (await getDb()).select({ id: user.id, name: user.name, email: user.email, role: user.role }).from(user).orderBy(asc(user.name)).limit(500);
  return Response.json(rows);
});
