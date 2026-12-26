"use client";
import { useCallback, useEffect, useState } from "react";
import { useApp } from "@/components/providers";
import type { Role } from "@/lib/api";
import { fullName, type Grave } from "@/lib/directory";
import { api, message } from "@/lib/request";

type Pending = { id: string; kind: string; firstName: string; lastName: string; sentBy: string };
type Person = { id: string; name: string; email: string; role: Role };

function GraveForm({ grave, onDone }: { grave: Grave | null; onDone: () => void }) {
  const { directory, reload } = useApp();
  const [problem, setProblem] = useState("");
  const [confirming, setConfirming] = useState(false);
  const run = async (job: () => Promise<unknown>) => {
    try { await job(); await reload(); onDone(); } catch (error) { setProblem(message(error)); }
  };
  const input = (name: keyof Grave, label: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <label className="block">{label}<input className="field mt-1 w-full" name={name} defaultValue={String(grave?.[name] ?? "")} {...props} /></label>
  );
  return (
    <form className="mt-4 grid gap-3 sm:grid-cols-2" onSubmit={(event) => {
      event.preventDefault();
      const data = new FormData(event.currentTarget);
      const body = { ...Object.fromEntries(data), notable: data.has("notable") };
      void run(() => (grave ? api(`/api/graves/${grave.id}`, "PUT", body) : api("/api/graves", "POST", body)));
    }}>
      {input("firstName", "First name", { required: true })}{input("middleName", "Middle name")}
      {input("lastName", "Last name", { required: true })}{input("suffix", "Suffix")}
      {input("bornOn", "Born", { type: "date" })}{input("diedOn", "Died", { type: "date" })}
      <label className="block">Section<select className="field mt-1 w-full" name="sectionId" required defaultValue={grave?.sectionId ?? ""}><option value="" disabled>Choose</option>{directory?.sections.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select></label>
      {input("knownFor", "Known for")}{input("row", "Row")}{input("plot", "Plot")}
      {input("lat", "Latitude", { required: true, inputMode: "decimal" })}{input("lng", "Longitude", { required: true, inputMode: "decimal" })}
      <label className="block sm:col-span-2">Biography<textarea className="field mt-1 w-full" rows={4} name="biography" defaultValue={grave?.biography ?? ""} /></label>
      <label className="flex items-center gap-2 sm:col-span-2"><input type="checkbox" name="notable" defaultChecked={grave?.notable} className="size-5 accent-field" /> Notable</label>
      {problem && <p role="alert" className="notice sm:col-span-2">{problem}</p>}
      <div className="flex flex-wrap gap-2 sm:col-span-2">
        <button className="button">Save grave</button>
        <button type="button" className="button-plain" onClick={onDone}>Cancel</button>
        {grave && (confirming
          ? <button type="button" className="button-plain text-red-800!" onClick={() => void run(() => api(`/api/graves/${grave.id}`, "DELETE"))}>Delete this grave and its photos</button>
          : <button type="button" className="button-plain" onClick={() => setConfirming(true)}>Delete…</button>)}
      </div>
    </form>
  );
}

export default function Page() {
  const { me, directory } = useApp();
  const [pending, setPending] = useState<Pending[]>([]);
  const [people, setPeople] = useState<Person[]>([]);
  const [editing, setEditing] = useState<string | null>(null);
  const [problem, setProblem] = useState("");
  const admin = me?.user?.role === "admin";

  const load = useCallback(async () => {
    try {
      const [p, u] = await Promise.all([api<Pending[]>("/api/admin/submissions"), api<Person[]>("/api/admin/users")]);
      setPending(p); setPeople(u); setProblem("");
    } catch (error) { setProblem(message(error)); }
  }, []);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- state is set after the fetch resolves
  useEffect(() => { if (admin) void load(); }, [admin, load]);
  const act = (job: Promise<unknown>) => job.then(load, async (e) => { await load(); setProblem(message(e)); });

  if (!me) return <main className="page">Loading…</main>;
  if (!admin) return <main className="page"><h1 className="title">Admins only</h1><p className="mt-3">Your account can&apos;t open this page.</p></main>;
  return (
    <main className="page">
      <h1 className="title">Admin</h1>
      {problem && <p role="alert" className="notice mt-4">{problem}</p>}
      <h2 className="subtitle">Photos to review</h2>
      {!pending.length && <p className="mt-2">Nothing is waiting.</p>}
      <ul className="mt-3 grid gap-4 sm:grid-cols-2">
        {pending.map((p) => (
          <li key={p.id} className="border border-ink/15">
            {/* eslint-disable-next-line @next/next/no-img-element -- private, admin-only image */}
            <img src={`/api/photos/${p.id}`} alt={`Submitted for ${p.firstName} ${p.lastName}`} className="aspect-video w-full bg-lawn object-contain" />
            <div className="p-3">
              <p className="font-semibold">{p.firstName} {p.lastName}</p>
              <p className="text-sm text-ink/70">{p.kind === "cleaned" ? "Cleaning" : "Photo"} from {p.sentBy}</p>
              <div className="mt-2 flex gap-2">
                <button className="button" onClick={() => act(api(`/api/admin/submissions/${p.id}`, "PATCH", { status: "approved" }))}>Approve</button>
                <button className="button-plain" onClick={() => act(api(`/api/admin/submissions/${p.id}`, "PATCH", { status: "declined" }))}>Decline</button>
              </div>
            </div>
          </li>
        ))}
      </ul>
      <h2 className="subtitle">Graves</h2>
      <div className="mt-3 flex flex-wrap gap-2">
        <button className="button" onClick={() => setEditing("new")}>Add a grave</button>
        <select aria-label="Edit a grave" className="field min-w-0 flex-1" value={editing && editing !== "new" ? editing : ""} onChange={(e) => setEditing(e.target.value || null)}>
          <option value="">Edit a grave</option>
          {directory?.graves.map((g) => <option key={g.id} value={g.id}>{fullName(g)}</option>)}
        </select>
      </div>
      {editing && <GraveForm key={editing} grave={directory?.graves.find((g) => g.id === editing) ?? null} onDone={() => setEditing(null)} />}
      <h2 className="subtitle">People</h2>
      <ul className="mt-3 divide-y divide-ink/10">
        {people.map((p) => (
          <li key={p.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
            <span className="min-w-0 break-words">{p.name}<span className="block text-sm text-ink/70">{p.email}</span></span>
            <select aria-label={`Role for ${p.name}`} className="field" value={p.role} disabled={p.id === me.user?.id} onChange={(e) => act(api(`/api/admin/users/${p.id}`, "PATCH", { role: e.target.value }))}>
              <option value="visitor">Visitor</option><option value="caretaker">Caretaker</option><option value="admin">Admin</option>
            </select>
          </li>
        ))}
      </ul>
    </main>
  );
}
