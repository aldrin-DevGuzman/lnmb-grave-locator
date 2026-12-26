import { and, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { graves, submissions } from "@/db/schema";
import { handle, HttpError, requireUser } from "@/lib/api";
import { MAX_PHOTO_BYTES, removePhoto, savePhoto, sniffImage } from "@/lib/photos";

const MAX_PENDING = 20;

export const POST = handle(async (request) => {
  const user = await requireUser(request);
  if (Number(request.headers.get("content-length") ?? 0) > MAX_PHOTO_BYTES + 100_000) throw new HttpError(413, "That photo is over 4 MB.");
  const form = await request.formData().catch(() => { throw new HttpError(400, "Attach a photo."); });
  const graveId = String(form.get("graveId") ?? "");
  const kind = form.get("kind") === "cleaned" ? "cleaned" : "photo";
  const file = form.get("photo");
  if (kind === "cleaned" && user.role === "visitor") throw new HttpError(403, "Only caretakers can log a cleaning.");
  if (!(file instanceof File) || !file.size) throw new HttpError(400, "Attach a photo.");
  if (file.size > MAX_PHOTO_BYTES) throw new HttpError(413, "That photo is over 4 MB.");

  const bytes = new Uint8Array(await file.arrayBuffer());
  const contentType = sniffImage(bytes);
  if (!contentType) throw new HttpError(415, "Use a JPEG, PNG or WebP photo.");

  const db = await getDb();
  if (!(await db.$count(graves, eq(graves.id, graveId)))) throw new HttpError(404, "That grave isn't in the directory.");
  const waiting = await db.$count(submissions, and(eq(submissions.userId, user.id), eq(submissions.status, "pending")));
  if (waiting >= MAX_PENDING) throw new HttpError(429, "You have a lot of photos waiting for review. Try again once some are checked.");

  const id = crypto.randomUUID();
  const name = `submissions/${id}`;
  await savePhoto(name, bytes, contentType);
  try {
    await db.insert(submissions).values({ id, graveId, userId: user.id, kind, file: name, contentType });
  } catch (error) {
    await removePhoto(name).catch(console.error);
    throw error;
  }
  return Response.json({ id, status: "pending" }, { status: 201 });
});
