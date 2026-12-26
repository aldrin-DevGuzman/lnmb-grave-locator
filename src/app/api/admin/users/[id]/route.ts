import { eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { user } from "@/db/schema";
import { handle, HttpError, readJson, requireUser } from "@/lib/api";

export const PATCH = handle(async (request, { params }: { params: Promise<{ id: string }> }) => {
  const admin = await requireUser(request, "admin");
  const { id } = await params;
  if (id === admin.id) throw new HttpError(400, "You can't change your own role.");
  const body = z.object({ role: z.enum(["visitor", "caretaker", "admin"]) }).safeParse(await readJson(request));
  if (!body.success) throw new HttpError(400, "Choose a role.");
  const [row] = await (await getDb()).update(user).set({ role: body.data.role }).where(eq(user.id, id)).returning({ id: user.id, role: user.role });
  if (!row) throw new HttpError(404, "Account not found.");
  return Response.json(row);
});
