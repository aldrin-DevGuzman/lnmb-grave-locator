"use client";
import { Navigation } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { useApp } from "@/components/providers";
import { SaveButton } from "@/components/save-button";
import { fullName, longDate } from "@/lib/directory";
import { api, message, shrinkPhoto } from "@/lib/request";

type Extras = { photos: string[]; lastCleaned: string | null };

function PhotoForm({ graveId, caretaker }: { graveId: string; caretaker: boolean }) {
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<{ ok: boolean; text: string } | null>(null);
  return (
    <form className="mt-4 space-y-3" onSubmit={async (event) => {
      event.preventDefault();
      const form = event.currentTarget, data = new FormData(form);
      setBusy(true); setNote(null);
      try {
        data.set("photo", await shrinkPhoto(data.get("photo") as File), "photo.jpg");
        data.set("graveId", graveId);
        await api("/api/submissions", "POST", data);
        form.reset();
        setNote({ ok: true, text: "Photo sent. It appears here once an admin approves it." });
      } catch (error) { setNote({ ok: false, text: message(error) }); }
      setBusy(false);
    }}>
      <label className="block">Photo of the grave<input className="mt-1 block w-full" type="file" name="photo" accept="image/*" required /></label>
      {caretaker && <label className="flex items-center gap-2"><input type="checkbox" name="kind" value="cleaned" className="size-5 accent-field" /> I cleaned this grave today</label>}
      <button className="button" disabled={busy}>{busy ? "Sending…" : "Send photo"}</button>
      {note && <p role={note.ok ? "status" : "alert"} className="notice">{note.text}</p>}
    </form>
  );
}

export function GraveRecord() {
  const id = useSearchParams().get("id") ?? "";
  const { directory, error, me } = useApp();
  const [extras, setExtras] = useState<Extras | null>(null);
  const grave = directory?.graves.find((g) => g.id === id);
  useEffect(() => {
    let current = true;
    if (id) api<Extras>(`/api/graves/${encodeURIComponent(id)}`).then((e) => { if (current) setExtras(e); }, () => { if (current) setExtras(null); });
    return () => { current = false; };
  }, [id]);

  if (!directory) return <main className="page">{error ?? "Loading record…"}</main>;
  if (!grave) return <main className="page"><h1 className="title">This grave isn&apos;t in the directory</h1><p className="mt-3"><Link className="link" href="/">Search the directory</Link></p></main>;
  const facts: [string, string | null | undefined][] = [
    ["Born", grave.bornOn && longDate(grave.bornOn)],
    ["Died", grave.diedOn && longDate(grave.diedOn)],
    ["Section", directory.sections.find((s) => s.id === grave.sectionId)?.name],
    ["Row", grave.row], ["Plot", grave.plot],
    ["Last cleaned", extras?.lastCleaned && longDate(extras.lastCleaned)],
  ];
  return (
    <main className="page">
      <h1 className="title">{fullName(grave)}</h1>
      {grave.knownFor && <p className="mt-2 text-xl text-ink/75">{grave.knownFor}</p>}
      <div className="mt-5 flex flex-wrap gap-2">
        <Link className="button" href={`/?g=${grave.id}`}><Navigation size={18} aria-hidden /> Show on map</Link>
        <SaveButton graveId={grave.id} />
      </div>
      <dl className="mt-8 grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 border-y border-ink/15 py-5">
        {facts.filter(([, v]) => v).map(([k, v]) => <div key={k} className="contents"><dt className="text-ink/70">{k}</dt><dd className="font-semibold">{v}</dd></div>)}
      </dl>
      {grave.biography && <p className="mt-6 max-w-prose whitespace-pre-line text-lg">{grave.biography}</p>}
      <h2 className="subtitle">Photos</h2>
      {extras?.photos.length ? (
        <ul className="mt-3 grid grid-cols-2 gap-2 md:grid-cols-3">
          {/* eslint-disable-next-line @next/next/no-img-element -- already resized on upload */}
          {extras.photos.map((p, i) => <li key={p}><img src={`/api/photos/${p}`} alt={`Grave of ${fullName(grave)}, photo ${i + 1}`} loading="lazy" className="aspect-square w-full object-cover" /></li>)}
        </ul>
      ) : <p className="mt-2">No photos yet.</p>}
      {me?.user ? <PhotoForm key={id} graveId={id} caretaker={me.user.role !== "visitor"} /> : <p className="mt-2"><Link className="link" href="/account">Sign in to add one</Link></p>}
    </main>
  );
}
