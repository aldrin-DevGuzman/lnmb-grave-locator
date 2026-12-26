"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { distance, type Point } from "@/lib/geo";

type Route = { line: number[][]; metres: number; seconds: number; steps: string[]; driving: boolean };
const REROUTE_METRES = 40;

/** Follows the visitor's position and keeps a Mapbox route to `target`. Without a token it still tracks position. */
export function useDirections(target: Point | null, token: string | undefined) {
  const [active, setActive] = useState(false);
  const [me, setMe] = useState<Point | null>(null);
  const [route, setRoute] = useState<Route | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const routedFrom = useRef<Point | null>(null);

  const stop = useCallback(() => { setActive(false); setMe(null); setRoute(null); setProblem(null); routedFrom.current = null; }, []);
  const start = useCallback(() => {
    setProblem(null);
    if (!("geolocation" in navigator)) return setProblem("This browser can't share your location.");
    routedFrom.current = null;
    setRoute(null);
    setActive(true);
  }, []);

  useEffect(() => {
    if (!active) return;
    const id = navigator.geolocation.watchPosition(
      (p) => { setMe({ lat: p.coords.latitude, lng: p.coords.longitude }); setProblem(null); },
      (e) => setProblem(e.code === e.PERMISSION_DENIED ? "Location is blocked. Allow it in your browser settings to get directions." : "Can't find your location yet. Try moving into the open."),
      { enableHighAccuracy: true, maximumAge: 5000, timeout: 20000 },
    );
    return () => navigator.geolocation.clearWatch(id);
  }, [active]);

  const lat = target?.lat, lng = target?.lng;
  useEffect(() => {
    if (!active || !me || !token || lat === undefined || lng === undefined) return;
    if (routedFrom.current && distance(routedFrom.current, me) < REROUTE_METRES) return;
    routedFrom.current = me;
    const driving = distance(me, { lat, lng }) > 3000;
    const url = `https://api.mapbox.com/directions/v5/mapbox/${driving ? "driving" : "walking"}/${me.lng},${me.lat};${lng},${lat}?geometries=geojson&overview=full&steps=true&access_token=${token}`;
    fetch(url)
      .then(async (r) => {
        const found = r.ok ? (await r.json()).routes?.[0] : null;
        if (!found) throw new Error(`Directions ${r.status}`);
        if (routedFrom.current !== me) return;
        setRoute({
          // Mapped paths can stop short of the plot, so finish the line at the grave itself.
          line: [...found.geometry.coordinates, [lng, lat]],
          metres: found.distance, seconds: found.duration, driving,
          steps: found.legs.flatMap((l: { steps: { maneuver: { instruction: string } }[] }) => l.steps.map((s) => s.maneuver.instruction)),
        });
      })
      .catch((e) => { console.error(e); if (routedFrom.current === me) routedFrom.current = null; });
  }, [active, me, token, lat, lng]);

  return { active, me, route, problem, start, stop };
}
