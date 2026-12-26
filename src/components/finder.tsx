"use client";
import { ArrowLeft, Navigation, Search, X } from "lucide-react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useDeferredValue, useEffect, useMemo, useState } from "react";
import { fullName, type Grave, lifespan, onThisDay, searchGraves, year } from "@/lib/directory";
import { distance, formatDistance, formatDuration, heading } from "@/lib/geo";
import { Plan } from "./plan";
import { useApp } from "./providers";
import { SaveButton } from "./save-button";
import { useDirections } from "./use-directions";

const TOKEN = process.env.NEXT_PUBLIC_MAPBOX_TOKEN;
const loading = () => <p className="grid h-full place-items-center bg-lawn">Loading map…</p>;
// If the map code can't be downloaded (offline), fall back to the drawn plan.
const Mapbox = dynamic(() => import("./mapbox").catch(() => ({ default: MapUnavailable })), { ssr: false, loading });
function MapUnavailable({ onFail }: { onFail: () => void }) {
  useEffect(onFail, [onFail]);
  return null;
}

export function GraveRow({ grave, section, onSelect }: { grave: Grave; section?: string; onSelect?: () => void }) {
  const body = (
    <>
      <span className="block font-display text-lg leading-tight">{fullName(grave)}</span>
      <span className="block text-sm text-ink/70">{[grave.knownFor, lifespan(grave), section].filter(Boolean).join(", ")}</span>
    </>
  );
  const style = "block w-full px-4 py-3 text-left hover:bg-lawn";
  return onSelect ? <button className={style} onClick={onSelect}>{body}</button> : <Link className={style} href={`/grave?id=${grave.id}`}>{body}</Link>;
}

export function Finder() {
  const params = useSearchParams();
  const { directory, error, online, reload } = useApp();
  const [query, setQuery] = useState("");
  const [sectionId, setSectionId] = useState("");
  const [notable, setNotable] = useState(false);
  const [mapFailed, setMapFailed] = useState(false);

  const typed = useDeferredValue(query);
  const results = useMemo(() => (directory ? searchGraves(directory, typed, { sectionId, notable }) : []), [directory, typed, sectionId, notable]);
  const anniversaries = useMemo(() => (directory ? onThisDay(directory.graves, new Date()) : []), [directory]);
  const selected = directory?.graves.find((g) => g.id === params.get("g")) ?? null;
  const directions = useDirections(selected, online ? TOKEN : undefined);
  const { stop } = directions;
  const sectionName = (id: string) => directory?.sections.find((s) => s.id === id)?.name;

  // Updates the URL without a router navigation, which would need the network and fail offline.
  const select = (g: Grave | null) => { stop(); window.history.replaceState(null, "", g ? `/?g=${g.id}` : "/"); };
  const away = directions.me && selected ? distance(directions.me, selected) : null;

  return (
    <div className="flex min-h-0 flex-1 flex-col-reverse md:flex-row">
      <section aria-label="Search" className="flex h-[52%] min-h-0 flex-col bg-white md:h-auto md:w-96 md:shrink-0">
        {selected ? (
          <div className="overflow-y-auto p-4">
            <button onClick={() => select(null)} className="link mb-3 flex items-center gap-1"><ArrowLeft size={16} aria-hidden /> All graves</button>
            <h1 className="font-display text-3xl leading-tight">{fullName(selected)}</h1>
            <p className="mt-1 text-ink/75">{[selected.knownFor, lifespan(selected)].filter(Boolean).join(", ")}</p>
            <p className="mt-3 font-semibold">{[sectionName(selected.sectionId), selected.row && `Row ${selected.row}`, selected.plot && `Plot ${selected.plot}`].filter(Boolean).join(", ")}</p>
            <div className="mt-4 flex flex-wrap gap-2">
              {directions.active
                ? <button className="button-plain" onClick={stop}><X size={18} aria-hidden /> Stop directions</button>
                : <button className="button" onClick={directions.start}><Navigation size={18} aria-hidden /> Get directions</button>}
              <Link className="button-plain" href={`/grave?id=${selected.id}`}>Full record</Link>
              <SaveButton graveId={selected.id} />
            </div>
            <div aria-live="polite" className="mt-4">
              {directions.problem && <p className="notice">{directions.problem}</p>}
              {directions.active && !directions.problem && away === null && <p>Finding your location…</p>}
              {away !== null && directions.me && (
                <p className="text-lg">
                  {away < 12 ? "You're here. Look for the name on the markers around you."
                    : directions.route ? <><strong>{formatDuration(directions.route.seconds)}</strong> {directions.route.driving ? "drive" : "walk"}, {formatDistance(directions.route.metres)}</>
                    : <><strong>{formatDistance(away)}</strong> to the {heading(directions.me, selected)}, in a straight line</>}
                </p>
              )}
            </div>
            {directions.route && (
              <ol className="mt-3 list-decimal space-y-1 pl-5">{directions.route.steps.map((s, i) => <li key={i}>{s}</li>)}</ol>
            )}
          </div>
        ) : (
          <>
            <div className="space-y-2 border-b border-ink/15 p-4">
              <h1 className="sr-only">Find a grave at the Libingan ng mga Bayani</h1>
              <label className="flex items-center gap-2 rounded border-2 border-field px-3 focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-route">
                <Search size={20} aria-hidden /><span className="sr-only">Name, section or year</span>
                <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Name, section or year" autoComplete="off" className="min-h-12 w-full bg-transparent text-lg outline-none" />
              </label>
              <div className="flex items-center gap-3">
                <select aria-label="Section" value={sectionId} onChange={(e) => setSectionId(e.target.value)} className="field min-w-0 flex-1">
                  <option value="">All sections</option>
                  {directory?.sections.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                </select>
                <label className="flex min-h-11 items-center gap-2"><input type="checkbox" checked={notable} onChange={(e) => setNotable(e.target.checked)} className="size-5 accent-field" /> Notable</label>
              </div>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto">
              {!directory && !error && <p className="p-4">Loading records…</p>}
              {!directory && error && <div className="p-4"><p className="notice mb-3">{error}</p><button className="button" onClick={() => void reload()}>Try again</button></div>}
              {!query && !sectionId && !notable && anniversaries.length > 0 && (
                <div className="border-b border-ink/15 bg-gold/15 py-3">
                  <h2 className="px-4 font-semibold">On this day</h2>
                  {anniversaries.map(({ grave, event, on }) => (
                    <button key={grave.id + event} className="block w-full px-4 py-2 text-left hover:underline" onClick={() => select(grave)}>{event} {year(on)}: {fullName(grave)}</button>
                  ))}
                </div>
              )}
              {directory && <p role="status" className="px-4 pt-3 text-sm text-ink/70">{results.length === 0 ? "No match. Check the spelling, or try only the last name." : `${results.length} ${results.length === 1 ? "grave" : "graves"}`}</p>}
              <ul className="divide-y divide-ink/10">
                {results.slice(0, 200).map((g) => <li key={g.id}><GraveRow grave={g} section={sectionName(g.sectionId)} onSelect={() => select(g)} /></li>)}
              </ul>
            </div>
          </>
        )}
      </section>
      <div className="relative min-h-0 flex-1">
        {directory && (TOKEN && online && !mapFailed
          ? <Mapbox token={TOKEN} directory={directory} graves={results} selected={selected} me={directions.me} route={directions.route?.line ?? null} onSelect={select} onFail={() => setMapFailed(true)} />
          : <Plan directory={directory} graves={results} selected={selected} me={directions.me} onSelect={select} />)}
      </div>
    </div>
  );
}
