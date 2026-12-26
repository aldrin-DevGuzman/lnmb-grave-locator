import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { submissions } from "@/db/schema";
import { handle, HttpError, readJson, requireUser } from "@/lib/api";
import { removePhoto } from "@/lib/photos";

export const PATCH = handle(async (request, { params }: { params: Promise<{ id: string }> }) => {
  await requireUser(request, "admin");
  const { id } = await params;
  const body = z.object({ status: z.enum(["approved", "declined"]) }).safeParse(await readJson(request));
  if (!body.success) throw new HttpError(400, "Approve or decline the photo.");
  const [row] = await (await getDb())
    .update(submissions)
    .set({ status: body.data.status })
    .where(and(eq(submissions.id, id), eq(submissions.status, "pending")))
    .returning();
  if (!row) throw new HttpError(409, "Someone already reviewed this photo.");
  if (row.status === "declined") await removePhoto(row.file).catch(console.error);
  return Response.json({ status: row.status });
});
