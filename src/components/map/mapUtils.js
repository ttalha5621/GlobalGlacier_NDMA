/** Pure GIS helpers — no Mapbox or React imports, easy to test. */
const R = 6371008.8; // mean Earth radius (m)
const rad = (d) => (d * Math.PI) / 180;

export function haversine([lng1, lat1], [lng2, lat2]) {
  const dLat = rad(lat2 - lat1);
  const dLng = rad(lng2 - lng1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}

export const pathLength = (pts) => pts.reduce((sum, p, i) => (i ? sum + haversine(pts[i - 1], p) : 0), 0);

/** Spherical polygon area (m²) — same approach as turf/area. */
export function polygonArea(pts) {
  if (pts.length < 3) return 0;
  const ring = [...pts, pts[0]];
  let total = 0;
  for (let i = 0; i < ring.length - 1; i++) {
    const [l1, p1] = ring[i];
    const [l2, p2] = ring[i + 1];
    total += rad(l2 - l1) * (2 + Math.sin(rad(p1)) + Math.sin(rad(p2)));
  }
  return Math.abs((total * R * R) / 2);
}

export function formatDistance(m, units = "metric") {
  if (units === "imperial") {
    const mi = m / 1609.344;
    return mi < 0.2 ? `${Math.round(m * 3.28084).toLocaleString()} ft` : `${mi.toLocaleString(undefined, { maximumFractionDigits: 2 })} mi`;
  }
  return m < 1000 ? `${Math.round(m).toLocaleString()} m` : `${(m / 1000).toLocaleString(undefined, { maximumFractionDigits: 2 })} km`;
}

export function formatArea(m2, units = "metric") {
  if (units === "imperial") {
    const mi2 = m2 / 2589988.11;
    return mi2 < 0.1 ? `${Math.round(m2 / 4046.856).toLocaleString()} acres` : `${mi2.toLocaleString(undefined, { maximumFractionDigits: 2 })} mi²`;
  }
  return m2 < 1e6 ? `${Math.round(m2).toLocaleString()} m²` : `${(m2 / 1e6).toLocaleString(undefined, { maximumFractionDigits: 2 })} km²`;
}

export const formatLngLat = (lng, lat, digits = 4) =>
  `${Math.abs(lat).toFixed(digits)}° ${lat >= 0 ? "N" : "S"}, ${Math.abs(lng).toFixed(digits)}° ${lng >= 0 ? "E" : "W"}`;

export function toDMS(value, pos, neg) {
  const abs = Math.abs(value);
  const d = Math.floor(abs);
  const mFloat = (abs - d) * 60;
  const m = Math.floor(mFloat);
  const s = ((mFloat - m) * 60).toFixed(1);
  return `${d}°${m}′${s}″${value >= 0 ? pos : neg}`;
}

/** Parse "lat, lng" (or "lng lat" when unambiguous) into [lng, lat]. */
export function parseCoordinates(text) {
  const m = text.trim().match(/^(-?\d+(?:\.\d+)?)\s*[,\s]\s*(-?\d+(?:\.\d+)?)$/);
  if (!m) return null;
  const a = parseFloat(m[1]);
  const b = parseFloat(m[2]);
  if (Math.abs(a) <= 90 && Math.abs(b) <= 180) return [b, a];
  if (Math.abs(b) <= 90 && Math.abs(a) <= 180) return [a, b];
  return null;
}

export function debounce(fn, ms) {
  let t;
  const d = (...args) => { clearTimeout(t); t = setTimeout(() => fn(...args), ms); };
  d.cancel = () => clearTimeout(t);
  return d;
}

export const escapeHtml = (v) =>
  String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
