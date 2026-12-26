import { asc, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { graves, submissions, user } from "@/db/schema";
import { handle, requireUser } from "@/lib/api";

export const GET = handle(async (request) => {
  await requireUser(request, "admin");
  const rows = await (await getDb())
    .select({ id: submissions.id, kind: submissions.kind, createdAt: submissions.createdAt, graveId: graves.id, firstName: graves.firstName, lastName: graves.lastName, sentBy: user.name })
    .from(submissions)
    .innerJoin(graves, eq(graves.id, submissions.graveId))
    .innerJoin(user, eq(user.id, submissions.userId))
    .where(eq(submissions.status, "pending"))
    .orderBy(asc(submissions.createdAt))
    .limit(100);
  return Response.json(rows);
});
