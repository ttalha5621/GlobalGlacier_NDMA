/**
 * Shareable map links: /map/<module>?v=lng,lat,zoom,bearing,pitch&l=layer,ids&b=basemap&t=1
 * Everything needed to reopen the exact same view lives in the URL.
 */
import { getViewSnapshot } from "./mapService";
import { MAP_LAYERS } from "../components/map/mapLayers";
import { BASEMAPS } from "../components/map/mapConfig";

export function buildShareUrl(state) {
  const { map } = state;
  const v = getViewSnapshot() || { center: map.view.center, zoom: map.view.zoom, bearing: 0, pitch: 0 };
  const layers = Object.entries(map.layers).filter(([, l]) => l.visible).map(([id]) => id);
  const scene = map.lastMapScene || "explorer";
  const p = new URLSearchParams();
  p.set("v", [v.center[0].toFixed(4), v.center[1].toFixed(4), v.zoom.toFixed(2), Math.round(v.bearing), Math.round(v.pitch)].join(","));
  if (layers.length) p.set("l", layers.join(","));
  p.set("b", map.basemap);
  if (map.terrain) p.set("t", "1");
  return `${window.location.origin}/map/${scene}?${p.toString()}`;
}

export async function copyShareLink(state) {
  const url = buildShareUrl(state);
  window.history.replaceState(null, "", url.replace(window.location.origin, ""));
  try { await navigator.clipboard.writeText(url); return true; } catch { return false; }
}

/** Parse a shared link. Returns null when the URL carries no view. */
export function parseShareParams(search) {
  const p = new URLSearchParams(search);
  const v = p.get("v")?.split(",").map(Number);
  if (!v || v.length < 3 || v.some((n) => Number.isNaN(n))) return null;
  const valid = new Set(MAP_LAYERS.map((l) => l.id));
  return {
    camera: { center: [v[0], v[1]], zoom: v[2], bearing: v[3] || 0, pitch: v[4] || 0 },
    layers: (p.get("l") || "").split(",").filter((id) => valid.has(id)),
    basemap: BASEMAPS.some((b) => b.id === p.get("b")) ? p.get("b") : null,
    terrain: p.get("t") === "1",
  };
}
