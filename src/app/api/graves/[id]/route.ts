import { and, desc, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { graves, sections, submissions } from "@/db/schema";
import { handle, HttpError, readJson, requireUser } from "@/lib/api";
import { graveInput } from "@/lib/grave-input";
import { removePhoto } from "@/lib/photos";

type Context = { params: Promise<{ id: string }> };

/** Approved photos and cleanings for one grave. */
export const GET = handle(async (_request, { params }: Context) => {
  const { id } = await params;
  const rows = await (await getDb())
    .select({ id: submissions.id, kind: submissions.kind, createdAt: submissions.createdAt })
    .from(submissions)
    .where(and(eq(submissions.graveId, id), eq(submissions.status, "approved")))
    .orderBy(desc(submissions.createdAt));
  return Response.json({ photos: rows.map((r) => r.id), lastCleaned: rows.find((r) => r.kind === "cleaned")?.createdAt ?? null });
});

export const PUT = handle(async (request, { params }: Context) => {
  await requireUser(request, "admin");
  const { id } = await params;
  const body = graveInput.safeParse(await readJson(request));
  if (!body.success) throw new HttpError(400, body.error.issues[0].message);
  const db = await getDb();
  if (!(await db.$count(sections, eq(sections.id, body.data.sectionId)))) throw new HttpError(400, "Choose a section");
  const [grave] = await db.update(graves).set(body.data).where(eq(graves.id, id)).returning();
  if (!grave) throw new HttpError(404, "That grave isn't in the directory.");
  return Response.json(grave);
});

export const DELETE = handle(async (request, { params }: Context) => {
  await requireUser(request, "admin");
  const { id } = await params;
  const db = await getDb();
  const files = await db.select({ file: submissions.file }).from(submissions).where(eq(submissions.graveId, id));
  const gone = await db.delete(graves).where(eq(graves.id, id)).returning({ id: graves.id });
  if (!gone.length) throw new HttpError(404, "That grave isn't in the directory.");
  await Promise.allSettled(files.map((f) => removePhoto(f.file)));
  return Response.json({ deleted: id });
});
