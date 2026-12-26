import { z } from "zod";

const optional = (max: number) => z.string().trim().max(max).nullish().transform((v) => v || null);
const day = z.union([z.iso.date(), z.literal(""), z.null()]).optional().transform((v) => v || null);

export const graveInput = z
  .object({
    firstName: z.string().trim().min(1, "Enter a first name").max(100),
    middleName: optional(100),
    lastName: z.string().trim().min(1, "Enter a last name").max(100),
    suffix: optional(20),
    knownFor: optional(200),
    biography: optional(5000),
    bornOn: day,
    diedOn: day,
    sectionId: z.string().min(1, "Choose a section"),
    row: optional(20),
    plot: optional(20),
    // Bounds around the cemetery, to catch swapped or mistyped coordinates.
    lat: z.coerce.number().min(14.51, "Latitude is outside the cemetery").max(14.53, "Latitude is outside the cemetery"),
    lng: z.coerce.number().min(121.03, "Longitude is outside the cemetery").max(121.055, "Longitude is outside the cemetery"),
    notable: z.boolean().default(false),
  })
  .refine((g) => !g.bornOn || !g.diedOn || g.bornOn <= g.diedOn, "The date of death is before the date of birth");

export function newGraveId(first: string, last: string) {
  const slug = `${first} ${last}`.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  return `${slug || "grave"}-${crypto.randomUUID().slice(0, 6)}`;
}
