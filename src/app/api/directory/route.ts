import { asc } from "drizzle-orm";
import { getDb } from "@/db";
import { graves, landmarks, sections } from "@/db/schema";
import { handle } from "@/lib/api";

// The whole directory in one response, so search and the map keep working offline.
export const GET = handle(async () => {
  const db = await getDb();
  const [s, l, g] = await Promise.all([
    db.select().from(sections).orderBy(asc(sections.name)),
    db.select().from(landmarks),
    db.select().from(graves).orderBy(asc(graves.lastName), asc(graves.firstName)),
  ]);
  return Response.json({ sections: s, landmarks: l, graves: g }, {
    headers: { "Cache-Control": "public, max-age=0, s-maxage=30, stale-while-revalidate=300" },
  });
});
