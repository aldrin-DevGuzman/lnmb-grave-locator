import { describe, expect, it } from "vitest";
import seed from "@/data/seed.json";
import { type Directory, fullName, lifespan, onThisDay, searchGraves } from "@/lib/directory";
import { distance, formatDuration, heading, projector } from "@/lib/geo";
import { graveInput } from "@/lib/grave-input";
import { sniffImage } from "@/lib/photos";

const directory = seed as unknown as Directory;
const ids = (q: string, f = {}) => searchGraves(directory, q, f).map((g) => g.id);

describe("search", () => {
  it("matches words in any order", () => expect(ids("ramos fid")).toEqual(["fidel-ramos"]));
  it("matches a year and what someone is known for", () => { expect(ids("1956 president")).toEqual(["elpidio-quirino"]); });
  it("filters by section", () => expect(ids("", { sectionId: "section-b" })).toEqual(["jose-crisol"]));
  it("returns nothing for an unknown name", () => expect(ids("zzz")).toEqual([]));
});

describe("records", () => {
  it("formats names", () => expect(fullName({ firstName: "Manuel", middleName: "B", lastName: "Fabon", suffix: "Sr" })).toBe("Manuel B. Fabon Sr."));
  it("formats life spans", () => { expect(lifespan({ bornOn: null, diedOn: null })).toBeNull(); expect(lifespan({ bornOn: null, diedOn: "1992-01-01" })).toBe("? – 1992"); });
  it("finds anniversaries", () => expect(onThisDay(directory.graves, new Date(2026, 6, 31)).map((a) => [a.grave.id, a.event])).toEqual([["fidel-ramos", "Died"]]));
  it("has seed data that passes the admin form's own rules", () => { for (const g of seed.graves) expect(graveInput.safeParse(g).error, g.id).toBeUndefined(); });
  it("rejects swapped coordinates and reversed dates", () => {
    const g = seed.graves[0];
    expect(graveInput.safeParse({ ...g, lat: g.lng, lng: g.lat }).success).toBe(false);
    expect(graveInput.safeParse({ ...g, bornOn: g.diedOn, diedOn: g.bornOn }).success).toBe(false);
  });
});

describe("geo", () => {
  const a = { lat: 14.52, lng: 121.04 };
  it("measures distance", () => expect(distance(a, { lat: 14.521, lng: 121.04 })).toBeCloseTo(111.2, 0));
  it("names directions", () => { expect(heading(a, { lat: 14.53, lng: 121.04 })).toBe("north"); expect(heading(a, { lat: 14.52, lng: 121.03 })).toBe("west"); });
  it("draws north up and east right", () => {
    const at = projector([a, { lat: 14.53, lng: 121.05 }], 100, 100, 10);
    expect(at({ lat: 14.53, lng: 121.05 }).y).toBeLessThan(at(a).y);
    expect(at({ lat: 14.53, lng: 121.05 }).x).toBeGreaterThan(at(a).x);
  });
  it("formats time", () => { expect(formatDuration(20)).toBe("1 min"); expect(formatDuration(3700)).toBe("1 h 2 min"); });
});

it("identifies images by content", () => {
  expect(sniffImage(new Uint8Array([0xff, 0xd8, 0xff, 0xe0]))).toBe("image/jpeg");
  expect(sniffImage(new TextEncoder().encode("<svg onload=alert(1)>"))).toBeNull();
});
