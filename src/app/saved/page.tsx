"use client";
import Link from "next/link";
import { GraveRow } from "@/components/finder";
import { useApp } from "@/components/providers";

export default function Page() {
  const { directory, me } = useApp();
  const saved = directory?.graves.filter((g) => me?.favorites.includes(g.id)) ?? [];
  return (
    <main className="page">
      <h1 className="title">Saved graves</h1>
      {!me || !directory ? <p className="mt-4">Loading…</p>
        : !me.user ? <p className="mt-4"><Link className="link" href="/account">Sign in</Link> to keep a list of graves you visit.</p>
        : !saved.length ? <p className="mt-4">Nothing saved yet. <Link className="link" href="/">Find a grave</Link> and choose Save.</p>
        : <ul className="mt-4 divide-y divide-ink/10">{saved.map((g) => <li key={g.id}><GraveRow grave={g} section={directory.sections.find((s) => s.id === g.sectionId)?.name} /></li>)}</ul>}
    </main>
  );
}
