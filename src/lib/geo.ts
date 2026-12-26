export type Point = { lat: number; lng: number };

export const CENTER: Point = { lat: 14.5199, lng: 121.0433 };
const rad = (d: number) => (d * Math.PI) / 180;

/** Great-circle distance in metres. */
export function distance(a: Point, b: Point) {
  const dLat = rad(b.lat - a.lat), dLng = rad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * 6371000 * Math.asin(Math.sqrt(h));
}

/** Compass direction from a to b, in words. */
export function heading(a: Point, b: Point) {
  const dLng = rad(b.lng - a.lng);
  const y = Math.sin(dLng) * Math.cos(rad(b.lat));
  const x = Math.cos(rad(a.lat)) * Math.sin(rad(b.lat)) - Math.sin(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.cos(dLng);
  const degrees = ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360;
  return ["north", "north-east", "east", "south-east", "south", "south-west", "west", "north-west"][Math.round(degrees / 45) % 8];
}

export const formatDistance = (m: number) => (m < 1000 ? `${Math.round(m)} m` : `${(m / 1000).toFixed(1)} km`);
export const formatDuration = (s: number) => {
  const minutes = Math.max(1, Math.round(s / 60));
  return minutes < 60 ? `${minutes} min` : `${Math.floor(minutes / 60)} h ${minutes % 60} min`;
};

/** Flat projection for the offline plan. Accurate enough across one cemetery. */
export function projector(points: Point[], width: number, height: number, pad: number) {
  const k = Math.cos(rad(CENTER.lat));
  const xs = points.map((p) => p.lng * k), ys = points.map((p) => p.lat);
  const minX = Math.min(...xs), maxX = Math.max(...xs), minY = Math.min(...ys), maxY = Math.max(...ys);
  const scale = Math.min((width - pad * 2) / (maxX - minX || 1e-6), (height - pad * 2) / (maxY - minY || 1e-6));
  const left = (width - (maxX - minX) * scale) / 2, top = (height - (maxY - minY) * scale) / 2;
  return (p: Point) => ({ x: left + (p.lng * k - minX) * scale, y: top + (maxY - p.lat) * scale });
}
