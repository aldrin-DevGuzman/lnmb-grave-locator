// Runs the real route handlers against an in-memory Postgres.
import { eq } from "drizzle-orm";
import { beforeAll, expect, it, vi } from "vitest";

vi.mock("next/server", () => ({ connection: async () => {} }));
delete process.env.DATABASE_URL;
process.env.PGLITE_DIR = "memory://";

const { getDb } = await import("@/db");
const { setup } = await import("@/db/setup");
const { user } = await import("@/db/schema");
const auth = await import("@/app/api/auth/[...all]/route");
const directory = await import("@/app/api/directory/route");
const favorites = await import("@/app/api/favorites/route");
const me = await import("@/app/api/me/route");
const graves = await import("@/app/api/graves/route");
const grave = await import("@/app/api/graves/[id]/route");
const submissions = await import("@/app/api/submissions/route");
const review = await import("@/app/api/admin/submissions/[id]/route");
const people = await import("@/app/api/admin/users/route");
const person = await import("@/app/api/admin/users/[id]/route");
const photo = await import("@/app/api/photos/[id]/route");

const at = "http://localhost:3000";
const req = (path: string, cookie = "", method = "GET", body?: unknown) =>
  new Request(at + path, { method, headers: { cookie, origin: at, ...(body && !(body instanceof FormData) ? { "content-type": "application/json" } : {}) }, body: body instanceof FormData ? body : body ? JSON.stringify(body) : undefined });
const ctx = (id: string) => ({ params: Promise.resolve({ id }) });
const none = undefined as never;
const JPEG = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3]);

async function join(name: string, extra = {}) {
  const r = await auth.POST(req("/api/auth/sign-up/email", "", "POST", { name, email: `${name}@example.com`, password: "correct horse", ...extra }));
  return { status: r.status, cookie: r.headers.getSetCookie().map((c) => c.split(";")[0]).join("; ") };
}
const send = (cookie: string, bytes: Uint8Array<ArrayBuffer>, kind = "photo") => {
  const form = new FormData();
  form.set("graveId", "fidel-ramos"); form.set("kind", kind); form.set("photo", new File([bytes], "x.jpg", { type: "image/jpeg" }));
  return submissions.POST(req("/api/submissions", cookie, "POST", form), none);
};

let visitor = "", admin = "";
beforeAll(async () => {
  const db = await getDb();
  await setup(db);
  await setup(db); // safe to run on every deploy
  visitor = (await join("visitor")).cookie;
  admin = (await join("admin")).cookie;
  await db.update(user).set({ role: "admin" }).where(eq(user.email, "admin@example.com"));
});

it("serves the seeded directory to anyone", async () => {
  const d = await (await directory.GET(req("/api/directory"), none)).json();
  expect([d.graves.length, d.sections.length, d.landmarks.length]).toEqual([31, 26, 9]);
});

it("doesn't let anyone sign up as an admin", async () => {
  const { cookie } = await join("sneaky", { role: "admin" });
  expect((await people.GET(req("/", cookie), none)).status).not.toBe(200);
});

it("saves and removes favorites", async () => {
  const set = (saved: boolean) => favorites.PUT(req("/", visitor, "PUT", { graveId: "fidel-ramos", saved }), none);
  const list = async () => (await (await me.GET(req("/", visitor), none)).json()).favorites;
  await set(true); await set(true);
  expect(await list()).toEqual(["fidel-ramos"]);
  await set(false);
  expect(await list()).toEqual([]);
  expect((await favorites.PUT(req("/", "", "PUT", { graveId: "fidel-ramos", saved: true }), none)).status).toBe(401);
});

it("keeps admin actions to admins", async () => {
  for (const [cookie, status] of [["", 401], [visitor, 403]] as const) {
    expect((await people.GET(req("/", cookie), none)).status).toBe(status);
    expect((await graves.POST(req("/", cookie, "POST", {}), none)).status).toBe(status);
    expect((await grave.DELETE(req("/", cookie, "DELETE"), ctx("fidel-ramos"))).status).toBe(status);
    expect((await review.PATCH(req("/", cookie, "PATCH", { status: "approved" }), ctx("x"))).status).toBe(status);
    expect((await person.PATCH(req("/", cookie, "PATCH", { role: "admin" }), ctx("x"))).status).toBe(status);
  }
});

it("hides a photo until an admin approves it", async () => {
  const { id } = await (await send(visitor, JPEG)).json();
  expect((await photo.GET(req("/"), ctx(id))).status).toBe(401);
  expect((await photo.GET(req("/", visitor), ctx(id))).status).toBe(403);
  expect((await photo.GET(req("/", admin), ctx(id))).status).toBe(200);
  expect((await review.PATCH(req("/", admin, "PATCH", { status: "approved" }), ctx(id))).status).toBe(200);
  expect((await review.PATCH(req("/", admin, "PATCH", { status: "declined" }), ctx(id))).status).toBe(409);
  const shown = await photo.GET(req("/"), ctx(id));
  expect(shown.headers.get("content-type")).toBe("image/jpeg");
  expect(new Uint8Array(await shown.arrayBuffer())).toEqual(JPEG);
  expect((await (await grave.GET(req("/"), ctx("fidel-ramos"))).json()).photos).toEqual([id]);
});

it("rejects files that aren't photos, and cleanings from visitors", async () => {
  expect((await send(visitor, new TextEncoder().encode("<html>"))).status).toBe(415);
  expect((await send(visitor, JPEG, "cleaned")).status).toBe(403);
});

it("lets an admin add, edit and delete a grave", async () => {
  const body = { firstName: "José", lastName: "Peña", sectionId: "section-i", lat: "14.52", lng: "121.043", bornOn: "" };
  const made = await (await graves.POST(req("/", admin, "POST", body), none)).json();
  expect(made).toMatchObject({ lat: 14.52, bornOn: null });
  expect(made.id).toMatch(/^jose-pena-/);
  const edited = await grave.PUT(req("/", admin, "PUT", { ...body, row: "4" }), ctx(made.id));
  expect((await edited.json()).row).toBe("4");
  expect((await graves.POST(req("/", admin, "POST", { ...body, sectionId: "nope" }), none)).status).toBe(400);
  expect((await grave.DELETE(req("/", admin, "DELETE"), ctx(made.id))).status).toBe(200);
  expect((await grave.DELETE(req("/", admin, "DELETE"), ctx(made.id))).status).toBe(404);
});
