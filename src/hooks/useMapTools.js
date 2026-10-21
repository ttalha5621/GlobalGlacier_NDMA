import { useEffect, useRef } from "react";
import mapboxgl from "mapbox-gl";
import { useDispatch, useSelector } from "react-redux";
import { setMeasure } from "../store/slices/mapSlice";
import { MEASURE_COLOR } from "../components/map/mapConfig";
import { LAYER_INDEX } from "../components/map/mapLayers";
import { fetchFeatureInfo } from "../services/geoServer";
import { pathLength, polygonArea, toDMS, escapeHtml, formatLngLat } from "../components/map/mapUtils";
import { TOP_ANCHOR } from "./useLayerSync";

const SRC = "ggp-measure";
const empty = { type: "FeatureCollection", features: [] };

function buildData(points, mode, cursor) {
  const pts = cursor ? [...points, cursor] : points;
  const features = points.map((p) => ({ type: "Feature", geometry: { type: "Point", coordinates: p }, properties: {} }));
  if (pts.length >= 2) features.push({ type: "Feature", geometry: { type: "LineString", coordinates: mode === "area" && pts.length >= 3 ? [...pts, pts[0]] : pts }, properties: {} });
  if (mode === "area" && pts.length >= 3) features.push({ type: "Feature", geometry: { type: "Polygon", coordinates: [[...pts, pts[0]]] }, properties: {} });
  return { type: "FeatureCollection", features };
}

function ensureMeasureLayers(map) {
  if (map.getSource(SRC)) return;
  map.addSource(SRC, { type: "geojson", data: empty });
  map.addLayer({ id: TOP_ANCHOR, type: "fill", source: SRC, filter: ["==", "$type", "Polygon"], paint: { "fill-color": MEASURE_COLOR, "fill-opacity": 0.18 } });
  map.addLayer({ id: "ggp-measure-line", type: "line", source: SRC, filter: ["==", "$type", "LineString"], paint: { "line-color": MEASURE_COLOR, "line-width": 2.5, "line-dasharray": [2, 1.2] } });
  map.addLayer({ id: "ggp-measure-points", type: "circle", source: SRC, filter: ["==", "$type", "Point"], paint: { "circle-radius": 5, "circle-color": "#fff", "circle-stroke-color": MEASURE_COLOR, "circle-stroke-width": 2.5 } });
}

/** Measure (distance / area) and Inspect tools for the single map instance. */
export function useMapTools(mapRef, styleVersion) {
  const tool = useSelector((s) => s.map.activeTool);
  const measure = useSelector((s) => s.map.measure);
  const dispatch = useDispatch();
  const points = useRef([]);
  const done = useRef(false);

  // (Re)create measurement layers whenever the style loads.
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !styleVersion) return;
    ensureMeasureLayers(map);
    map.getSource(SRC).setData(buildData(points.current, tool, null));
  }, [styleVersion, mapRef, tool]);

  // "Clear" from the panel resets the geometry.
  useEffect(() => {
    if (measure !== null) return;
    points.current = [];
    done.current = false;
    mapRef.current?.getSource(SRC)?.setData(empty);
  }, [measure, mapRef]);

  // Distance / area interaction.
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !styleVersion || (tool !== "distance" && tool !== "area")) return;
    points.current = [];
    done.current = false;
    map.getSource(SRC)?.setData(empty);
    map.doubleClickZoom.disable();
    map.getCanvas().style.cursor = "crosshair";
    let frame = 0;

    const report = (finished) => {
      const pts = points.current;
      const value = tool === "distance" ? pathLength(pts) : polygonArea(pts);
      dispatch(setMeasure({ mode: tool, value, points: pts.length, done: finished, coords: pts }));
    };
    const onClick = (e) => {
      if (done.current) { points.current = []; done.current = false; }
      const p = [e.lngLat.lng, e.lngLat.lat];
      const last = points.current[points.current.length - 1];
      if (last) {
        const a = map.project(last);
        if (Math.hypot(a.x - e.point.x, a.y - e.point.y) < 4) return; // ignore dbl-click duplicates
      }
      points.current = [...points.current, p];
      map.getSource(SRC)?.setData(buildData(points.current, tool, null));
      report(false);
    };
    const onMove = (e) => {
      if (done.current || !points.current.length) return;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => map.getSource(SRC)?.setData(buildData(points.current, tool, [e.lngLat.lng, e.lngLat.lat])));
    };
    const onDbl = (e) => {
      e.preventDefault();
      done.current = true;
      cancelAnimationFrame(frame);
      map.getSource(SRC)?.setData(buildData(points.current, tool, null));
      report(true);
    };
    map.on("click", onClick);
    map.on("mousemove", onMove);
    map.on("dblclick", onDbl);
    return () => {
      cancelAnimationFrame(frame);
      map.off("click", onClick);
      map.off("mousemove", onMove);
      map.off("dblclick", onDbl);
      map.doubleClickZoom.enable();
      map.getCanvas().style.cursor = "";
      map.getSource(SRC)?.setData(empty);
    };
  }, [tool, styleVersion, mapRef, dispatch]);

  // Inspect tool: coordinates + GeoServer GetFeatureInfo for visible vector layers.
  const layers = useSelector((s) => s.map.layers);
  const layersRef = useRef(layers);
  useEffect(() => { layersRef.current = layers; }, [layers]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || tool !== "inspect") return;
    map.getCanvas().style.cursor = "help";
    let ctrl = null;
    let popup = null;

    const onClick = async (e) => {
      ctrl?.abort();
      ctrl = new AbortController();
      const { lng, lat } = e.lngLat;
      const head = `<div style="font-weight:600;font-size:13px;margin-bottom:4px">Location</div>
        <div style="font-size:12px;opacity:.85" class="notranslate">${formatLngLat(lng, lat, 5)}<br/>${toDMS(lat, "N", "S")} ${toDMS(lng, "E", "W")}</div>`;
      const queryable = Object.entries(layersRef.current)
        .filter(([id, l]) => l.visible && LAYER_INDEX[id]?.provider === "geoserver" && LAYER_INDEX[id]?.vector)
        .slice(0, 4).map(([id]) => LAYER_INDEX[id]);
      popup?.remove();
      popup = new mapboxgl.Popup({ maxWidth: "300px" }).setLngLat(e.lngLat)
        .setHTML(head + (queryable.length ? `<div style="font-size:12px;margin-top:8px;opacity:.7">Querying ${queryable.length} layer(s)…</div>` : ""))
        .addTo(map);
      if (!queryable.length) return;
      const results = await Promise.allSettled(queryable.map((def) => fetchFeatureInfo(def, e.lngLat, { signal: ctrl.signal })));
      if (ctrl.signal.aborted) return;
      const blocks = results.map((r, i) => {
        const def = queryable[i];
        if (r.status === "rejected") return `<div style="margin-top:8px;font-size:12px"><b>${escapeHtml(def.name)}</b><br/><span style="opacity:.7">Details unavailable for this layer.</span></div>`;
        if (!r.value.length) return `<div style="margin-top:8px;font-size:12px"><b>${escapeHtml(def.name)}</b><br/><span style="opacity:.7">No feature here.</span></div>`;
        const props = Object.entries(r.value[0].properties || {}).slice(0, 8)
          .map(([k, v]) => `<tr><td style="opacity:.65;padding-right:8px">${escapeHtml(k)}</td><td>${escapeHtml(v)}</td></tr>`).join("");
        return `<div style="margin-top:8px;font-size:12px"><b>${escapeHtml(def.name)}</b><table class="notranslate" style="margin-top:4px">${props}</table></div>`;
      });
      popup.setHTML(head + blocks.join(""));
    };
    map.on("click", onClick);
    return () => {
      ctrl?.abort();
      popup?.remove();
      map.off("click", onClick);
      map.getCanvas().style.cursor = "";
    };
  }, [tool, mapRef]);
}
