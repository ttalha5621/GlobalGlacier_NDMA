/**
 * GeoServer + generic OGC helpers. All URLs derive from ENV — UI components never build OGC URLs.
 */
import { api } from "./api";
import { ENV } from "../config/env";
import { buildSld } from "../components/map/layerStyles";

const BBOX_TOKEN = "{bbox-epsg-3857}";

const qs = (params) =>
  Object.entries(params)
    .filter(([, v]) => v !== undefined && v !== null && v !== "")
    .map(([k, v]) => `${k}=${k === "BBOX" || k === "bbox" ? v : encodeURIComponent(v)}`)
    .join("&");

export const getWorkspaceBase = (workspace = ENV.GEOSERVER_WORKSPACE) => `${ENV.GEOSERVER_URL}/${workspace}`;
export const getWMSUrl = ({ workspace } = {}) => `${getWorkspaceBase(workspace)}/wms`;
export const getWFSUrl = ({ workspace } = {}) => `${getWorkspaceBase(workspace)}/wfs`;
export const getWMTSUrl = ({ workspace } = {}) => `${getWorkspaceBase(workspace)}/gwc/service/wmts`;
export const qualifiedName = (layer, workspace = ENV.GEOSERVER_WORKSPACE) =>
  layer.includes(":") ? layer : `${workspace}:${layer}`;

/** WFS GeoJSON URL (EPSG:4326) — used for small vector layers drawn directly by Mapbox. */
export const wfsGeoJsonUrl = (layer, extra = {}) => `${getWFSUrl()}?${qs({
  service: "WFS", version: "2.0.0", request: "GetFeature", typeNames: qualifiedName(layer), outputFormat: "application/json", srsName: "EPSG:4326", ...extra,
})}`;

/** Mapbox raster tile template for a WMS layer (EPSG:3857, 256px tiles). */
export function buildWmsTileUrl({ url, layers, version = "1.1.1", styles = "", format = "image/png", time, sldBody }) {
  const crsKey = version === "1.3.0" ? "CRS" : "SRS";
  return `${url}?${qs({
    SERVICE: "WMS", REQUEST: "GetMap", VERSION: version, LAYERS: layers, STYLES: styles,
    FORMAT: format, TRANSPARENT: "true", WIDTH: 256, HEIGHT: 256, [crsKey]: "EPSG:3857", TIME: time, SLD_BODY: sldBody,
    BBOX: BBOX_TOKEN,
  })}`;
}

/** GeoServer's global WMS endpoint — required for SLD_BODY with qualified layer names. */
export const getRootWMSUrl = () => `${ENV.GEOSERVER_URL}/wms`;

/** GeoWebCache WMTS (KVP) tile template — used when a layer sets `service: "wmts"`. */
export function buildWmtsTileUrl({ layer, workspace, style = "", format = "image/png" }) {
  return `${getWMTSUrl({ workspace })}?${qs({
    SERVICE: "WMTS", REQUEST: "GetTile", VERSION: "1.0.0", LAYER: qualifiedName(layer, workspace), STYLE: style,
    TILEMATRIXSET: "EPSG:900913", TILEMATRIX: "EPSG:900913:{z}", TILEROW: "{y}", TILECOL: "{x}", FORMAT: format,
  })}`;
}

/** Resolve a catalogue entry (mapLayers.js) to a tile URL template. */
export function tileUrlForLayer(def) {
  if (def.provider === "geoserver") {
    if (def.service === "wmts") return buildWmtsTileUrl({ layer: def.layer, workspace: def.workspace });
    const name = qualifiedName(def.layer, def.workspace);
    if (def.style) return buildWmsTileUrl({ url: getRootWMSUrl(), layers: name, sldBody: buildSld(name, def.style) });
    return buildWmsTileUrl({ url: getWMSUrl({ workspace: def.workspace }), layers: name });
  }
  if (def.wmsStyle) {
    const st = def.wmsStyle;
    const sld = `<StyledLayerDescriptor version="1.0.0" xmlns="http://www.opengis.net/sld" xmlns:ogc="http://www.opengis.net/ogc"><NamedLayer><Name>${def.wmsLayer}</Name><UserStyle><FeatureTypeStyle><Rule>`
      + `<PolygonSymbolizer><Fill><CssParameter name="fill">${st.fill}</CssParameter></Fill><Stroke><CssParameter name="stroke">${st.stroke}</CssParameter><CssParameter name="stroke-width">1</CssParameter></Stroke></PolygonSymbolizer>`
      + `<PointSymbolizer><Graphic><Mark><WellKnownName>triangle</WellKnownName><Fill><CssParameter name="fill">${st.fill}</CssParameter></Fill><Stroke><CssParameter name="stroke">${st.stroke}</CssParameter><CssParameter name="stroke-width">1.2</CssParameter></Stroke></Mark><Size>${st.size}</Size></Graphic></PointSymbolizer>`
      + `</Rule></FeatureTypeStyle></UserStyle></NamedLayer></StyledLayerDescriptor>`;
    return buildWmsTileUrl({ url: def.url, layers: def.wmsLayer, version: def.version, time: def.time, sldBody: sld });
  }
  return buildWmsTileUrl({ url: def.url, layers: def.wmsLayer, version: def.version, time: def.time });
}

export function getLegendGraphicUrl(def) {
  if (def.provider !== "geoserver" || !ENV.GEOSERVER_URL) return null;
  return `${getWMSUrl({ workspace: def.workspace })}?${qs({
    SERVICE: "WMS", REQUEST: "GetLegendGraphic", VERSION: "1.0.0", FORMAT: "image/png",
    WIDTH: 16, HEIGHT: 16, LAYER: qualifiedName(def.layer, def.workspace),
    LEGEND_OPTIONS: "fontAntiAliasing:true;fontSize:11;forceLabels:on",
  })}`;
}

/**
 * Reachability check. Through the same-origin proxy we can read the real status
 * (502/504 = proxy could not reach GeoServer). For a direct cross-origin URL we use
 * `no-cors`, which resolves for any reachable server even without CORS headers.
 */
export async function pingGeoServer({ timeout = 8000 } = {}) {
  if (!ENV.GEOSERVER_URL) return "unconfigured";
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), timeout);
  const url = `${getWMSUrl()}?SERVICE=WMS&REQUEST=GetCapabilities&VERSION=1.1.1`;
  const sameOrigin = url.startsWith(window.location.origin);
  try {
    const r = await fetch(url, { mode: sameOrigin ? "same-origin" : "no-cors", signal: ctrl.signal, cache: "no-store" });
    if (r.type === "opaque") return "online";
    return r.status < 500 ? "online" : "offline";
  } catch {
    return "offline";
  } finally {
    clearTimeout(t);
  }
}

/**
 * Request one real tile the same way Mapbox will, and explain any failure in plain words.
 * Returns null when the layer is fine, otherwise a user-facing message.
 */
export async function probeLayer(def, { signal } = {}) {
  // A tile over the HKH region (EPSG:3857).
  const url = tileUrlForLayer(def).replace(BBOX_TOKEN, "6261721.36,1878516.41,11271098.44,4696291.02");
  let r;
  try {
    r = await fetch(url, { signal, cache: "no-store" });
  } catch (e) {
    if (e?.name === "AbortError") return null;
    return url.startsWith(window.location.origin)
      ? "The GeoServer could not be reached. Check the network/VPN connection."
      : "The browser blocked the GeoServer response (CORS). Use the built-in proxy (VITE_GEOSERVER_PROXY) or enable CORS on GeoServer.";
  }
  if (r.status >= 500) return "The GeoServer could not be reached through the proxy. Check the network/VPN connection.";
  if (!r.ok) return `GeoServer answered HTTP ${r.status} for this layer.`;
  const type = r.headers.get("content-type") || "";
  if (type.includes("xml") || type.includes("text")) {
    const text = await r.text();
    const msg = /<ServiceException[^>]*>([\s\S]*?)<\/ServiceException>/.exec(text)?.[1]?.trim();
    return `GeoServer error: ${(msg || text).replace(/\s+/g, " ").slice(0, 180)}`;
  }
  return null;
}

export async function fetchCapabilities({ signal, workspace } = {}) {
  const { data } = await api.get(getWMSUrl({ workspace }), {
    params: { SERVICE: "WMS", REQUEST: "GetCapabilities", VERSION: "1.3.0" }, responseType: "text", signal,
  });
  const doc = new DOMParser().parseFromString(data, "text/xml");
  return [...doc.querySelectorAll("Layer > Name")].map((n) => n.textContent);
}

/** WFS feature count (resultType=hits) — cheap, no geometry transferred. */
export async function fetchFeatureCount(layer, { signal, workspace } = {}) {
  const { data } = await api.get(getWFSUrl({ workspace }), {
    params: { service: "WFS", version: "2.0.0", request: "GetFeature", typeNames: qualifiedName(layer, workspace), resultType: "hits" },
    responseType: "text", signal, timeout: 12000,
  });
  const m = /numberMatched="(\d+)"/.exec(data) || /numberOfFeatures="(\d+)"/.exec(data);
  if (!m) throw new Error("Unexpected WFS response");
  return Number(m[1]);
}

/** Bounding-box WFS query — use only when vector features are really needed. */
export async function fetchFeaturesInBBox(layer, bbox, { signal, workspace, maxFeatures = 500 } = {}) {
  const { data } = await api.get(getWFSUrl({ workspace }), {
    params: {
      service: "WFS", version: "2.0.0", request: "GetFeature", typeNames: qualifiedName(layer, workspace),
      outputFormat: "application/json", srsName: "EPSG:4326", count: maxFeatures, bbox: `${bbox.join(",")},EPSG:4326`,
    },
    signal,
  });
  if (!data || data.type !== "FeatureCollection") throw new Error("Invalid GeoJSON");
  return data;
}

/** WMS GetFeatureInfo at a clicked point (EPSG:4326 lng/lat). */
export async function fetchFeatureInfo(def, lngLat, { signal } = {}) {
  const d = 0.0005;
  const bbox = [lngLat.lng - d, lngLat.lat - d, lngLat.lng + d, lngLat.lat + d].join(",");
  const { data } = await api.get(getWMSUrl({ workspace: def.workspace }), {
    params: {
      SERVICE: "WMS", VERSION: "1.1.1", REQUEST: "GetFeatureInfo", LAYERS: qualifiedName(def.layer, def.workspace),
      QUERY_LAYERS: qualifiedName(def.layer, def.workspace), INFO_FORMAT: "application/json", FEATURE_COUNT: 3,
      SRS: "EPSG:4326", BBOX: bbox, WIDTH: 101, HEIGHT: 101, X: 50, Y: 50,
    },
    signal, timeout: 8000,
  });
  return data?.features || [];
}

/* ---------- Layer extents (for "fit map to layer") ---------- */
let extentsPromise = null;
/** Bounding boxes [w, s, e, n] of every layer on the NDMA GeoServer, read once from GetCapabilities. */
export function geoserverExtents() {
  if (!extentsPromise) {
    extentsPromise = fetch(`${getWMSUrl()}?SERVICE=WMS&REQUEST=GetCapabilities&VERSION=1.1.1`)
      .then((r) => r.text())
      .then((txt) => {
        const doc = new DOMParser().parseFromString(txt, "text/xml");
        const out = {};
        [...doc.querySelectorAll("Layer > Layer")].forEach((l) => {
          const name = l.querySelector("Name")?.textContent?.split(":").pop();
          const b = l.querySelector("LatLonBoundingBox");
          if (name && b) out[name] = ["minx", "miny", "maxx", "maxy"].map((k) => Number(b.getAttribute(k)));
        });
        return out;
      })
      .catch(() => { extentsPromise = null; return {}; });
  }
  return extentsPromise;
}

const WORLD = [-180, -60, 180, 80];
/** Extent of a catalogue layer: explicit, from GeoServer capabilities, or the world for global datasets. */
export async function layerExtent(def) {
  if (def.extent) return def.extent;
  if (def.provider === "geoserver" || def.provider === "geojson") {
    const ext = (await geoserverExtents())[def.provider === "geojson" ? def.wfsLayer : def.layer];
    if (ext) return ext;
  }
  return WORLD;
}

/* ---------- Layer health check ---------- */
// Zoom-2 tile over South/Central Asia (EPSG:3857) — every layer in the catalogue has data here.
const HEALTH_BBOX = "5009377.09,0,10018754.17,5009377.09";

/**
 * Fetch one real tile for a layer and report whether it loads and contains data.
 * Returns { status: "ok" | "empty" | "error", ms, detail }.
 */
export async function checkLayerHealth(def, { timeout = 20000 } = {}) {
  if (def.provider === "geojson") {
    const t0 = performance.now();
    try {
      const r = await fetch(wfsGeoJsonUrl(def.wfsLayer, { count: 5000 }));
      const j = await r.json();
      const n = j?.features?.length || 0;
      return { status: n ? "ok" : "empty", ms: Math.round(performance.now() - t0), detail: n ? `${n} features loaded (vector)` : "No features" };
    } catch {
      return { status: "error", ms: Math.round(performance.now() - t0), detail: "Unreachable (network or CORS)" };
    }
  }
  const url = tileUrlForLayer(def).replace(BBOX_TOKEN, def.healthBbox || HEALTH_BBOX);
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeout);
  const t0 = performance.now();
  try {
    const r = await fetch(url, { signal: ctrl.signal, cache: "no-store" });
    const ms = Math.round(performance.now() - t0);
    const type = r.headers.get("content-type") || "";
    if (!r.ok) return { status: "error", ms, detail: `HTTP ${r.status}` };
    if (!type.includes("image")) {
      const text = await r.text();
      const msg = /<ServiceException[^>]*>([\s\S]*?)<\/ServiceException>/.exec(text)?.[1]?.trim();
      return { status: "error", ms, detail: (msg || "Server returned an error").replace(/\s+/g, " ").slice(0, 120) };
    }
    const bmp = await createImageBitmap(await r.blob());
    const canvas = new OffscreenCanvas(bmp.width, bmp.height);
    const g = canvas.getContext("2d");
    g.drawImage(bmp, 0, 0);
    const d = g.getImageData(0, 0, bmp.width, bmp.height).data;
    let filled = 0;
    for (let i = 3; i < d.length; i += 4) if (d[i] > 20) filled++;
    const pct = (100 * filled) / (bmp.width * bmp.height);
    return pct > 0.05 ? { status: "ok", ms, detail: `${pct.toFixed(1)}% of test tile has data` } : { status: "empty", ms, detail: "Loads, but no data in the test area" };
  } catch (e) {
    return { status: "error", ms: Math.round(performance.now() - t0), detail: e?.name === "AbortError" ? "Timed out" : "Unreachable (network or CORS)" };
  } finally {
    clearTimeout(timer);
  }
}
