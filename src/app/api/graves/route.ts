import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { graves, sections } from "@/db/schema";
import { handle, HttpError, readJson, requireUser } from "@/lib/api";
import { graveInput, newGraveId } from "@/lib/grave-input";

export const POST = handle(async (request) => {
  await requireUser(request, "admin");
  const body = graveInput.safeParse(await readJson(request));
  if (!body.success) throw new HttpError(400, body.error.issues[0].message);
  const db = await getDb();
  if (!(await db.$count(sections, eq(sections.id, body.data.sectionId)))) throw new HttpError(400, "Choose a section");
  const [grave] = await db.insert(graves).values({ ...body.data, id: newGraveId(body.data.firstName, body.data.lastName) }).returning();
  return Response.json(grave, { status: 201 });
});
