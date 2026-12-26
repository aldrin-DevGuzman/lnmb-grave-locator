"use client";
import type { Directory, Grave } from "@/lib/directory";
import { fullName } from "@/lib/directory";
import { distance, projector, type Point } from "@/lib/geo";

const W = 800, H = 700;

/** A drawn plan of the cemetery. Needs no tiles, so it works offline and without a Mapbox token. */
export function Plan({ directory, graves, selected, me, onSelect }: { directory: Directory; graves: Grave[]; selected: Grave | null; me: Point | null; onSelect: (g: Grave) => void }) {
  const all = [...directory.sections, ...directory.landmarks, ...directory.graves];
  if (!all.length) return null;
  const at = projector(all, W, H, 60);
  const near = me && all.some((p) => distance(me, p) < 400) ? at(me) : null;
  const target = selected && at(selected);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-full w-full bg-lawn" role="group" aria-label="Plan of the cemetery, north at the top">
      {directory.sections.filter((s) => s.id !== "tuks").map((s) => {
        const p = at(s);
        return <text key={s.id} x={p.x} y={p.y} textAnchor="middle" className="fill-field text-[22px] md:text-[13px]">{s.name.replace("Section ", "")}</text>;
      })}
      {directory.landmarks.map((l) => {
        const p = at(l);
        return (
          <g key={l.id}>
            <rect x={p.x - 5} y={p.y - 5} width={10} height={10} className="fill-ink/70" />
            {/* The gate sits just left of two other landmarks, so its label goes on the other side. */}
            <text x={p.x + (l.kind === "gate" ? -10 : 10)} y={p.y + 5} textAnchor={l.kind === "gate" ? "end" : "start"} className="fill-ink text-[20px] md:text-[12px]">{l.kind === "memorial" ? "Unknown Soldiers" : l.name}</text>
          </g>
        );
      })}
      {near && target && <line x1={near.x} y1={near.y} x2={target.x} y2={target.y} strokeWidth={4} strokeDasharray="8 6" className="stroke-route" />}
      {graves.map((g) => {
        const p = at(g), on = g.id === selected?.id;
        return (
          <g key={g.id} role="button" tabIndex={0} aria-label={fullName(g)} aria-pressed={on} className="cursor-pointer"
            onClick={() => onSelect(g)} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onSelect(g); } }}>
            <circle cx={p.x} cy={p.y} r={22} fill="transparent" />
            <circle cx={p.x} cy={p.y} r={on ? 12 : 8} strokeWidth={2} className={on ? "fill-gold stroke-ink" : "fill-field stroke-white"} />
          </g>
        );
      })}
      {near && <circle cx={near.x} cy={near.y} r={9} strokeWidth={4} className="fill-route stroke-white" />}
    </svg>
  );
}
