import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { submissions } from "@/db/schema";
import { handle, HttpError, requireUser } from "@/lib/api";
import { openPhoto } from "@/lib/photos";

export const GET = handle(async (request, { params }: { params: Promise<{ id: string }> }) => {
  const { id } = await params;
  const [row] = await (await getDb()).select().from(submissions).where(eq(submissions.id, id));
  if (!row) throw new HttpError(404, "Photo not found.");
  if (row.status !== "approved") await requireUser(request, "admin");
  const body = await openPhoto(row.file);
  if (!body) throw new HttpError(404, "Photo not found.");
  return new Response(body, {
    headers: {
      "Content-Type": row.contentType,
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": row.status === "approved" ? "public, max-age=3600, s-maxage=3600" : "private, no-store",
    },
  });
});
