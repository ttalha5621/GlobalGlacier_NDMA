/**
 * Thin registry around the single Mapbox instance.
 * The instance lives in MapboxMap's useRef; this module only exposes it to
 * search, reports and tools without putting it into React state or Redux.
 */
let mapInstance = null;
let spinSuppressedUntil = 0;
const pointerListeners = new Set();

export const registerMap = (map) => {
  mapInstance = map;
  if (import.meta.env.DEV) window.__ggpMap = map; // debugging aid in development only
};
export const unregisterMap = (map) => { if (mapInstance === map) mapInstance = null; };
export const getMap = () => mapInstance;

export const onPointerMove = (cb) => { pointerListeners.add(cb); return () => pointerListeners.delete(cb); };
export const emitPointer = (lngLat) => pointerListeners.forEach((cb) => cb(lngLat));

/** Globe auto-rotation must not fight a camera flight. */
export const suppressSpin = (ms) => { spinSuppressedUntil = Math.max(spinSuppressedUntil, Date.now() + ms); };
export const spinSuppressedFor = () => Math.max(0, spinSuppressedUntil - Date.now());

export function flyTo({ center, zoom, bearing = 0, pitch = 0 }, { duration = 2200 } = {}) {
  if (!mapInstance) return;
  suppressSpin(duration + 400);
  mapInstance.flyTo({ center, zoom, bearing, pitch, duration, essential: true });
}

/** Fly while keeping the current tilt (used with 3D terrain). */
export function flyToKeepPitch(cam) {
  if (!mapInstance) return;
  flyTo({ ...cam, pitch: Math.max(mapInstance.getPitch(), 55), bearing: mapInstance.getBearing() });
}

/**
 * Fit the map to a layer's extent, leaving room for the floating panels so the data is fully visible.
 * Global extents become a whole-world view.
 */
export function fitLayerExtent(bbox) {
  if (!mapInstance) return;
  const [w, s, e, n] = bbox;
  const padding = visiblePadding();
  suppressSpin(2400);
  if (e - w > 300) {
    // Global layer → whole-world view centred on the visible area.
    const c = mapInstance.getContainer();
    mapInstance.flyTo({ center: [70, 25], zoom: c.clientWidth >= 900 ? 1.4 : 0.6, pitch: 0, bearing: 0, padding, duration: 1600, essential: true });
    return;
  }
  mapInstance.fitBounds([[w, s], [e, n]], { padding, duration: 1600, maxZoom: 9, pitch: mapInstance.getPitch() > 20 ? 45 : 0, bearing: 0, essential: true });
}

/** Padding that keeps a fitted area clear of whatever floats over the map (side panel or bottom sheet, toolbar, module header). */
function visiblePadding() {
  const c = mapInstance.getContainer().getBoundingClientRect();
  const pad = { top: 24, bottom: 40, left: 24, right: 64 }; // right: Mapbox zoom/compass controls
  const panel = document.querySelector("[data-map-panel]")?.getBoundingClientRect();
  if (panel && panel.width) {
    if (panel.width < c.width * 0.6) pad.left = Math.max(pad.left, panel.right - c.left + 24); // side panel
    else pad.bottom = Math.max(pad.bottom, c.bottom - panel.top + 24); // bottom sheet
  }
  const tb = document.querySelector('nav[aria-label="Map tools"]')?.getBoundingClientRect();
  if (tb && tb.width) {
    if (tb.width > tb.height) pad.bottom = Math.max(pad.bottom, c.bottom - tb.top + 16);
    else pad.left = Math.max(pad.left, tb.right - c.left + 16);
  }
  const head = document.querySelector("[data-scene-header]")?.getBoundingClientRect();
  if (head && head.width && head.bottom > c.top) pad.top = Math.max(pad.top, head.bottom - c.top + 16);
  // Never pad away more than ~75% of either dimension.
  const shrink = (a, b, size) => { const over = a + b - size * 0.75; return over > 0 ? [a - (over * a) / (a + b), b - (over * b) / (a + b)] : [a, b]; };
  [pad.left, pad.right] = shrink(pad.left, pad.right, c.width);
  [pad.top, pad.bottom] = shrink(pad.top, pad.bottom, c.height);
  return pad;
}

export function fitBounds(bbox) {
  if (!mapInstance) return;
  suppressSpin(1800);
  mapInstance.fitBounds(bbox, { padding: 60, duration: 1400, maxZoom: 12 });
}

export function getViewSnapshot() {
  if (!mapInstance) return null;
  const c = mapInstance.getCenter();
  const b = mapInstance.getBounds();
  return {
    center: [c.lng, c.lat], zoom: mapInstance.getZoom(), bearing: mapInstance.getBearing(), pitch: mapInstance.getPitch(),
    bounds: [b.getWest(), b.getSouth(), b.getEast(), b.getNorth()],
  };
}

/** Capture the current map as PNG without needing preserveDrawingBuffer. */
export function captureMapImage() {
  return new Promise((resolve, reject) => {
    if (!mapInstance) return reject(new Error("Map not ready"));
    mapInstance.once("render", () => {
      try { resolve(mapInstance.getCanvas().toDataURL("image/png")); } catch (e) { reject(e); }
    });
    mapInstance.triggerRepaint();
  });
}
