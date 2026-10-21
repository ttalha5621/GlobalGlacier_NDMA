import { useEffect, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { MAP_LAYERS, LAYER_INDEX } from "../components/map/mapLayers";
import { tileUrlForLayer, probeLayer, wfsGeoJsonUrl } from "../services/geoServer";
import { setLayerStatus } from "../store/slices/mapSlice";
import { notify } from "../store/slices/uiSlice";
import { ENV } from "../config/env";

const OPACITY_PROP = { raster: "raster-opacity", heatmap: "heatmap-opacity", circle: "circle-opacity", fill: "fill-opacity", line: "line-opacity" };
const opacityProp = (def) => OPACITY_PROP[def.layerType || "raster"];
const srcId = (id) => `ggp-src-${id}`;
const lyrId = (id) => `ggp-lyr-${id}`;
export const TOP_ANCHOR = "ggp-measure-fill"; // tool layers always stay above data

/** Find the layer id that a catalogue layer must be inserted *below*, to respect catalogue order. */
function beforeIdFor(map, order) {
  for (let i = order + 1; i < MAP_LAYERS.length; i++) {
    const id = lyrId(MAP_LAYERS[i].id);
    if (map.getLayer(id)) return id;
  }
  return map.getLayer(TOP_ANCHOR) ? TOP_ANCHOR : undefined;
}

function syncLayers(map, layers, dispatch) {
  MAP_LAYERS.forEach((def, order) => {
    try { syncOne(map, def, order, layers, dispatch); } catch (e) {
      // One bad layer must never stop the others from syncing.
      // (During a basemap swap this fails harmlessly; the next style.load re-syncs everything.)
      if (import.meta.env.DEV) console.warn(`[layers] ${def.id}:`, e?.message);
    }
  });
}

function syncOne(map, def, order, layers, dispatch) {
  {
    const state = layers[def.id];
    const s = srcId(def.id);
    const l = lyrId(def.id);
    if (state.visible && !map.getLayer(l)) {
      if ((def.provider === "geoserver" || def.provider === "geojson") && !ENV.GEOSERVER_URL) {
        dispatch(notify({ type: "warning", title: "GeoServer not configured", message: "Set VITE_GEOSERVER_URL in the .env file to load NDMA layers." }));
        return;
      }
      if (!map.getSource(s)) {
        // Mapbox rejects `attribution: undefined` (validation error event, not an exception) — only set it when present.
        const source = def.provider === "geojson"
          ? { type: "geojson", data: wfsGeoJsonUrl(def.wfsLayer) }
          : { type: "raster", tiles: [tileUrlForLayer(def)], tileSize: 256 };
        if (def.attribution) source.attribution = def.attribution;
        map.addSource(s, source);
      }
      const type = def.layerType || "raster";
      const paint = type === "raster" ? { "raster-fade-duration": 250 } : { ...def.paint };
      paint[opacityProp(def)] = state.opacity;
      if (type === "circle") paint["circle-stroke-opacity"] = state.opacity;
      map.addLayer({ id: l, type, source: s, paint }, beforeIdFor(map, order));
      if (!map.getLayer(l)) {
        // Mapbox refused the layer (reported as an "error" event). Surface it instead of spinning forever.
        dispatch(setLayerStatus({ id: def.id, status: "error" }));
        dispatch(notify({ type: "error", title: `Unable to add ${def.name}`, message: "The map rejected this layer's configuration." }));
        return;
      }
      dispatch(setLayerStatus({ id: def.id, status: "loading" }));
      if (def.provider === "geoserver") runProbe(def, dispatch);
    }
    if (map.getLayer(l)) {
      map.setLayoutProperty(l, "visibility", state.visible ? "visible" : "none");
      map.setPaintProperty(l, opacityProp(def), state.opacity);
      if (def.layerType === "circle") map.setPaintProperty(l, "circle-stroke-opacity", state.opacity);
    }
  }
}

const probed = new Map(); // layer id → last probe time (avoid re-probing on every toggle)
async function runProbe(def, dispatch) {
  const last = probed.get(def.id);
  if (last && Date.now() - last < 60000) return;
  probed.set(def.id, Date.now());
  const problem = await probeLayer(def);
  if (!problem) return;
  probed.delete(def.id);
  dispatch(setLayerStatus({ id: def.id, status: "error" }));
  dispatch(notify({ type: "error", title: `Unable to load ${def.name}`, message: problem }));
}

/**
 * Keeps Mapbox in sync with Redux layer state.
 * Sources are added lazily the first time a layer is shown (no wasted tile requests)
 * and are re-added automatically after a basemap (style) change.
 */
export function useLayerSync(mapRef, styleVersion) {
  const layers = useSelector((s) => s.map.layers);
  const dispatch = useDispatch();
  const reported = useRef(new Set());
  const [rebuild, setRebuild] = useState(0);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !styleVersion) return;
    // During a basemap swap the new style isn't ready yet; the next style.load bumps styleVersion and re-syncs.
    try { syncLayers(map, layers, dispatch); } catch (e) { if (import.meta.env.DEV) console.warn("[layers] sync deferred:", e?.message); }
  }, [layers, styleVersion, rebuild, mapRef, dispatch]);

  // When GeoServer comes back online, rebuild failed NDMA layers so their tiles are requested again.
  const geoserver = useSelector((s) => s.status.geoserver);
  const layerStatus = useSelector((s) => s.map.layerStatus);
  const prevGs = useRef(geoserver);
  useEffect(() => {
    const map = mapRef.current;
    const recovered = prevGs.current !== "online" && geoserver === "online";
    prevGs.current = geoserver;
    if (!map || !recovered) return;
    MAP_LAYERS.filter((d) => d.provider === "geoserver" && layerStatus[d.id] === "error").forEach((d) => {
      try {
        if (map.getLayer(lyrId(d.id))) map.removeLayer(lyrId(d.id));
        if (map.getSource(srcId(d.id))) map.removeSource(srcId(d.id));
      } catch { /* ignore */ }
      reported.current.delete(d.id);
      dispatch(setLayerStatus({ id: d.id, status: "retry" }));
    });
    setRebuild((n) => n + 1);
  }, [geoserver, layerStatus, mapRef, dispatch]);

  // Tile errors / load completion → per-layer status + one friendly notification per layer.
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const idFromSource = (sourceId) => (sourceId && sourceId.startsWith("ggp-src-") ? sourceId.slice(8) : null);
    const onError = (e) => {
      const id = idFromSource(e.sourceId);
      if (!id) return;
      dispatch(setLayerStatus({ id, status: "error" }));
      if (reported.current.has(id)) return;
      reported.current.add(id);
      const def = LAYER_INDEX[id];
      dispatch(notify({
        type: "error", title: `Unable to load ${def?.name || "layer"}`,
        message: def?.provider === "geoserver" ? "Please check the GeoServer connection." : `The ${def?.source || "data"} service did not respond.`,
      }));
    };
    const onData = (e) => {
      const id = idFromSource(e.sourceId);
      if (id && e.isSourceLoaded) dispatch(setLayerStatus({ id, status: "loaded" }));
    };
    map.on("error", onError);
    map.on("sourcedata", onData);
    return () => { map.off("error", onError); map.off("sourcedata", onData); };
  }, [mapRef, styleVersion, dispatch]);
}
