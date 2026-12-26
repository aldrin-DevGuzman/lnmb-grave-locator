import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { favorites, graves } from "@/db/schema";
import { handle, HttpError, readJson, requireUser } from "@/lib/api";

export const PUT = handle(async (request) => {
  const user = await requireUser(request);
  const body = z.object({ graveId: z.string(), saved: z.boolean() }).safeParse(await readJson(request));
  if (!body.success) throw new HttpError(400, "Choose a grave to save.");
  const { graveId, saved } = body.data;
  const db = await getDb();
  if (saved) {
    if (!(await db.$count(graves, eq(graves.id, graveId)))) throw new HttpError(404, "That grave isn't in the directory.");
    await db.insert(favorites).values({ userId: user.id, graveId }).onConflictDoNothing();
  } else {
    await db.delete(favorites).where(and(eq(favorites.userId, user.id), eq(favorites.graveId, graveId)));
  }
  return Response.json({ saved });
});
