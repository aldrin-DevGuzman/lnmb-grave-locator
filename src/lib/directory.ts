import type { graves, landmarks, sections } from "@/db/schema";
type Wire<T> = { [K in keyof T]: T[K] extends Date ? string : T[K] };
export type Grave = Wire<typeof graves.$inferSelect>;
export type Section = typeof sections.$inferSelect;
export type Landmark = typeof landmarks.$inferSelect;
export type Directory = { graves: Grave[]; sections: Section[]; landmarks: Landmark[] };

export function fullName(g: Pick<Grave, "firstName" | "middleName" | "lastName" | "suffix">) {
  const middle = g.middleName && (g.middleName.length === 1 ? `${g.middleName}.` : g.middleName);
  const suffix = g.suffix && (/^(jr|sr)$/i.test(g.suffix) ? `${g.suffix}.` : g.suffix);
  return [g.firstName, middle, g.lastName, suffix].filter(Boolean).join(" ");
}

export const year = (d: string | null) => d?.slice(0, 4) ?? null;
export function lifespan(g: Pick<Grave, "bornOn" | "diedOn">) {
  if (!g.bornOn && !g.diedOn) return null;
  return `${year(g.bornOn) ?? "?"} – ${year(g.diedOn) ?? "?"}`;
}
export const longDate = (d: string) =>
  new Date(`${d.slice(0, 10)}T00:00:00Z`).toLocaleDateString("en-PH", { dateStyle: "long", timeZone: "UTC" });

const fold = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9 ]+/g, " ");

/** Every typed word must match the start of some word in the record, so "ramos fid" finds Fidel V. Ramos. */
export function searchGraves(d: Directory, query: string, filter: { sectionId?: string; notable?: boolean } = {}) {
  const words = fold(query).split(" ").filter(Boolean);
  const names = new Map(d.sections.map((s) => [s.id, s.name]));
  return d.graves.filter((g) => {
    if (filter.sectionId && g.sectionId !== filter.sectionId) return false;
    if (filter.notable && !g.notable) return false;
    const hay = fold([fullName(g), g.knownFor, names.get(g.sectionId), year(g.bornOn), year(g.diedOn)].filter(Boolean).join(" ")).split(" ");
    return words.every((w) => hay.some((h) => h.startsWith(w)));
  });
}

/** Graves whose birth or death falls on this month and day. */
export function onThisDay(all: Grave[], today: Date) {
  const key = `${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
  return all.flatMap((grave) => [
    ...(grave.bornOn?.slice(5) === key ? [{ grave, event: "Born" as const, on: grave.bornOn }] : []),
    ...(grave.diedOn?.slice(5) === key ? [{ grave, event: "Died" as const, on: grave.diedOn }] : []),
  ]);
}
