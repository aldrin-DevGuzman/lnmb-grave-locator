"use client";
import "mapbox-gl/dist/mapbox-gl.css";
import mapboxgl, { type GeoJSONSource, type Map as MapboxMap, type Marker } from "mapbox-gl";
import { useEffect, useRef, useState } from "react";
import { type Directory, fullName, type Grave } from "@/lib/directory";
import { CENTER, type Point } from "@/lib/geo";

const COLOR = { field: "#1d4a31", gold: "#d9a21b", ink: "#14201a", route: "#1f4fb0", white: "#ffffff" };
const collection = <T extends Point>(items: T[], properties: (item: T) => Record<string, unknown>) => ({
  type: "FeatureCollection" as const,
  features: items.map((item) => ({ type: "Feature" as const, geometry: { type: "Point" as const, coordinates: [item.lng, item.lat] }, properties: properties(item) })),
});
const line = (coordinates: number[][]) => ({ type: "Feature" as const, geometry: { type: "LineString" as const, coordinates }, properties: {} });

type Props = { token: string; directory: Directory; graves: Grave[]; selected: Grave | null; me: Point | null; route: number[][] | null; onSelect: (g: Grave) => void; onFail: () => void };

export default function Mapbox({ token, directory, graves, selected, me, route, onSelect, onFail }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const map = useRef<MapboxMap | null>(null);
  const dot = useRef<Marker | null>(null);
  const [ready, setReady] = useState(false);
  const latest = useRef({ directory, onSelect, onFail });
  useEffect(() => { latest.current = { directory, onSelect, onFail }; });

  useEffect(() => {
    if (!mapboxgl.supported()) { latest.current.onFail(); return; }
    let loaded = false;
    const m = new mapboxgl.Map({ accessToken: token, container: box.current!, style: "mapbox://styles/mapbox/outdoors-v12", center: [CENTER.lng, CENTER.lat], zoom: 15.6 });
    map.current = m;
    m.addControl(new mapboxgl.NavigationControl({ visualizePitch: false }), "top-right");
    // Before the style loads, any error (bad token, no network) means there is no map to show.
    m.on("error", (e) => { console.error(e.error); if (!loaded) latest.current.onFail(); });
    m.on("load", () => {
      loaded = true;
      const { sections, landmarks } = latest.current.directory;
      m.addSource("route", { type: "geojson", data: line([]) });
      m.addSource("sections", { type: "geojson", data: collection(sections.filter((s) => s.id !== "tuks"), (s) => ({ name: s.name })) });
      m.addSource("landmarks", { type: "geojson", data: collection(landmarks, (l) => ({ name: l.name })) });
      m.addSource("graves", { type: "geojson", data: collection([] as Grave[], () => ({})), cluster: true, clusterRadius: 32, clusterMaxZoom: 17 });
      m.addSource("selected", { type: "geojson", data: collection([] as Grave[], () => ({})) });
      m.addLayer({ id: "route", type: "line", source: "route", layout: { "line-cap": "round", "line-join": "round" }, paint: { "line-color": COLOR.route, "line-width": 6 } });
      m.addLayer({ id: "sections", type: "symbol", source: "sections", layout: { "text-field": ["get", "name"], "text-size": 13 }, paint: { "text-color": COLOR.field, "text-halo-color": COLOR.white, "text-halo-width": 1.5 } });
      m.addLayer({ id: "landmarks", type: "circle", source: "landmarks", paint: { "circle-radius": 5, "circle-color": COLOR.ink, "circle-stroke-color": COLOR.white, "circle-stroke-width": 2 } });
      m.addLayer({ id: "landmark-names", type: "symbol", source: "landmarks", layout: { "text-field": ["get", "name"], "text-size": 12, "text-anchor": "left", "text-offset": [0.8, 0] }, paint: { "text-color": COLOR.ink, "text-halo-color": COLOR.white, "text-halo-width": 1.5 } });
      m.addLayer({ id: "clusters", type: "circle", source: "graves", filter: ["has", "point_count"], paint: { "circle-radius": 17, "circle-color": COLOR.field, "circle-stroke-color": COLOR.white, "circle-stroke-width": 2 } });
      m.addLayer({ id: "cluster-count", type: "symbol", source: "graves", filter: ["has", "point_count"], layout: { "text-field": ["get", "point_count_abbreviated"], "text-size": 13 }, paint: { "text-color": COLOR.white } });
      m.addLayer({ id: "graves", type: "circle", source: "graves", filter: ["!", ["has", "point_count"]], paint: { "circle-radius": 8, "circle-color": COLOR.field, "circle-stroke-color": COLOR.white, "circle-stroke-width": 2 } });
      m.addLayer({ id: "selected", type: "circle", source: "selected", paint: { "circle-radius": 12, "circle-color": COLOR.gold, "circle-stroke-color": COLOR.ink, "circle-stroke-width": 2 } });
      m.on("click", "graves", (e) => {
        const hit = e.features?.[0] as { properties?: { id?: string } } | undefined;
        const grave = latest.current.directory.graves.find((g) => g.id === hit?.properties?.id);
        if (grave) latest.current.onSelect(grave);
      });
      m.on("click", "clusters", (e) => m.easeTo({ center: e.lngLat, zoom: m.getZoom() + 2 }));
      for (const id of ["graves", "clusters"]) {
        m.on("mouseenter", id, () => { m.getCanvas().style.cursor = "pointer"; });
        m.on("mouseleave", id, () => { m.getCanvas().style.cursor = ""; });
      }
      setReady(true);
    });
    return () => { map.current = null; dot.current = null; m.remove(); };
  }, [token]);

  useEffect(() => {
    if (ready) map.current?.getSource<GeoJSONSource>("graves")?.setData(collection(graves, (g) => ({ id: g.id, name: fullName(g) })));
  }, [ready, graves]);

  useEffect(() => {
    if (!ready) return;
    map.current?.getSource<GeoJSONSource>("selected")?.setData(collection(selected ? [selected] : [], (g) => ({ id: g.id })));
    if (selected) map.current?.flyTo({ center: [selected.lng, selected.lat], zoom: 18, essential: false });
  }, [ready, selected]);

  useEffect(() => {
    const m = map.current;
    if (!ready || !m) return;
    m.getSource<GeoJSONSource>("route")?.setData(line(route ?? []));
    if (route?.length) {
      const bounds = new mapboxgl.LngLatBounds();
      route.forEach(([lng, lat]) => bounds.extend([lng, lat]));
      m.fitBounds(bounds, { padding: 70, maxZoom: 18 });
    }
  }, [ready, route]);

  useEffect(() => {
    if (!ready || !map.current) return;
    if (!me) { dot.current?.remove(); dot.current = null; return; }
    dot.current ??= new mapboxgl.Marker({ color: COLOR.route }).setLngLat([me.lng, me.lat]).addTo(map.current);
    dot.current.setLngLat([me.lng, me.lat]);
  }, [ready, me]);

  return <div ref={box} className="h-full w-full bg-lawn" role="region" aria-label="Map of the cemetery" />;
}
