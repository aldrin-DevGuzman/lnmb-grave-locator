import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { favorites } from "@/db/schema";
import { handle, HttpError, requireUser } from "@/lib/api";

export const GET = handle(async (request) => {
  try {
    const user = await requireUser(request);
    const rows = await (await getDb()).select({ id: favorites.graveId }).from(favorites).where(eq(favorites.userId, user.id));
    return Response.json({ user, favorites: rows.map((r) => r.id) });
  } catch (error) {
    if (error instanceof HttpError && error.status === 401) return Response.json({ user: null, favorites: [] });
    throw error;
  }
});
