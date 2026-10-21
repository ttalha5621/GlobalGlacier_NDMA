/**
 * Live analysis of NDMA GeoServer layers for the AI guide and Analytics.
 * Everything here is computed from the actual data on GeoServer (WFS attributes or WMS rasters),
 * cached for the session, and turned into plain-text facts the AI can quote.
 */
import { ENV } from "../config/env";
import { api } from "./api";
import { getWFSUrl, qualifiedName } from "./geoServer";
import { getLayer, TIMESERIES_YEARS, geoserverYearLayer } from "../components/map/mapLayers";
import { getKnowledge } from "../data/layerKnowledge";
import { readSummary, scenarioAnalysis } from "./snowTrends";

const cache = new Map();
const once = (key, fn) => {
  if (!cache.has(key)) cache.set(key, fn().catch((e) => { cache.delete(key); throw e; }));
  return cache.get(key);
};

const wfsJson = async (layer, params = {}) => {
  const { data } = await api.get(getWFSUrl(), {
    params: { service: "WFS", version: "2.0.0", request: "GetFeature", typeNames: qualifiedName(layer), outputFormat: "application/json", ...params },
    timeout: 60000,
  });
  if (!data?.features) throw new Error("Invalid GeoJSON");
  return data.features.map((f) => f.properties);
};

const countBy = (rows, key, pick = (v) => v) => {
  const m = {};
  rows.forEach((r) => { const k = pick(r[key]); if (k !== undefined && k !== null && k !== "" && k !== "NA") m[k] = (m[k] || 0) + 1; });
  return Object.entries(m).sort((a, b) => b[1] - a[1]);
};
const fmt = (n) => Math.round(n).toLocaleString("en-US");

/**
 * The glacier layer holds several records per glacier (repeat surveys + internal-rock/lake outlines).
 * Keep true glacier boundaries, take the latest survey per glacier, and measure change between surveys.
 */
export function dedupeGlaciers(rows) {
  const byId = new Map();
  rows.filter((r) => r.line_type === "glac_bound").forEach((r) => {
    const list = byId.get(r.glac_id) || [];
    list.push(r);
    byId.set(r.glac_id, list);
  });
  const latest = [];
  const pairs = [];
  byId.forEach((list) => {
    list.sort((a, b) => String(a.anlys_time).localeCompare(String(b.anlys_time)));
    const last = list[list.length - 1];
    latest.push(last);
    const first = list[0];
    const years = (Date.parse(last.anlys_time) - Date.parse(first.anlys_time)) / 3.156e10;
    if (list.length > 1 && years >= 3 && first.db_area > 0) pairs.push({ name: last.glac_name, a0: first.db_area, a1: last.db_area, y0: first.anlys_time?.slice(0, 4), y1: last.anlys_time?.slice(0, 4), years });
  });
  // Robust measure: glaciers ≥ 5 km² only (small outlines are dominated by digitising differences between surveys),
  // median of each glacier's own yearly % change.
  const robust = pairs.filter((p) => p.a0 >= 5);
  const median = (arr) => { const a = [...arr].sort((x, y) => x - y); return a.length ? a[Math.floor(a.length / 2)] : 0; };
  const before = robust.reduce((s, p) => s + p.a0, 0), after = robust.reduce((s, p) => s + p.a1, 0);
  const medianYears = Math.round(median(robust.map((p) => p.years)));
  const pct = before ? (100 * (after - before)) / before : 0;
  const medianPctPerYear = median(robust.map((p) => (100 * (p.a1 / p.a0 - 1)) / p.years));
  const examples = pairs.filter((p) => p.name && p.name !== "None" && p.a0 > 50).sort((a, b) => b.a0 - a.a0).slice(0, 4)
    .map((p) => `${p.name} ${fmt(p.a0)} → ${fmt(p.a1)} km² (${p.y0}–${p.y1})`);
  return {
    latest,
    change: { n: robust.length, allPairs: pairs.length, before, after, pct, medianYears, pctPerYear: medianPctPerYear, shrunkPct: robust.length ? (100 * robust.filter((p) => p.a1 < p.a0).length) / robust.length : 0, examples },
  };
}

/** Ordinary least-squares line through (x, y) with R². */
export function linearTrend(points) {
  const n = points.length;
  const mx = points.reduce((s, p) => s + p.x, 0) / n;
  const my = points.reduce((s, p) => s + p.y, 0) / n;
  const sxy = points.reduce((s, p) => s + (p.x - mx) * (p.y - my), 0);
  const sxx = points.reduce((s, p) => s + (p.x - mx) ** 2, 0);
  const slope = sxy / sxx;
  const intercept = my - slope * mx;
  const ssTot = points.reduce((s, p) => s + (p.y - my) ** 2, 0);
  const ssRes = points.reduce((s, p) => s + (p.y - (intercept + slope * p.x)) ** 2, 0);
  const resid = Math.sqrt(ssRes / Math.max(1, n - 2));
  return { slope, intercept, r2: ssTot ? 1 - ssRes / ssTot : 0, mean: my, resid, predict: (x) => intercept + slope * x };
}

/* ---------- GLOF inventory ---------- */
export const glofRows = () => once("glofRows", () => wfsJson("GLOF"));

export const glofStats = () => once("glof", async () => {
  const rows = await glofRows();
  const year = (r) => Number(r.Year_exact) || Number(r.Year_appro) || null;
  const decades = {};
  rows.forEach((r) => { const y = year(r); if (y >= 1900) decades[Math.floor(y / 10) * 10] = (decades[Math.floor(y / 10) * 10] || 0) + 1; });
  const pk = rows.filter((r) => r.Country === "Pakistan");
  const full = Object.entries(decades).filter(([d]) => +d >= 1950 && +d <= 2010).map(([d, c]) => ({ x: +d, y: c }));
  const trend = linearTrend(full);
  const latestYear = Math.max(...rows.map(year).filter(Boolean));
  const months = countBy(rows, "Month", (v) => (Number(v) ? ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][Number(v) - 1] : undefined));
  const lives = rows.reduce((s, r) => s + (Number(r.Lives_tota) || 0), 0);
  return {
    total: rows.length, pakistan: pk.length, latestYear, decades, trend,
    lines: [
      `GeoServer GLOF inventory: ${rows.length} recorded outburst events (High Mountain Asia), latest recorded year ${latestYear}.`,
      `By country: ${countBy(rows, "Country").map(([k, v]) => `${k} ${v}`).join(", ")}.`,
      `Pakistan: ${pk.length} events; most affected river basins in Pakistan: ${countBy(pk, "River_Basi").slice(0, 5).map(([k, v]) => `${k} (${v})`).join(", ")}.`,
      `By lake type: ${countBy(rows, "Lake_type").map(([k, v]) => `${k} ${v}`).join(", ")}.`,
      `Lake-formation drivers where known: ${countBy(rows, "Driver_lak").filter(([k]) => k !== "Unknown").map(([k, v]) => `${k} ${v}`).join(", ")}.`,
      `Seasonality (events with a known month): ${months.slice(0, 4).map(([k, v]) => `${k} ${v}`).join(", ")} — the risk season is June to September.`,
      `${countBy(rows, "Repeat").find(([k]) => k === "Y")?.[1] || 0} events came from lakes that burst more than once; ${countBy(rows, "Transbound").find(([k]) => k === "Y")?.[1] || 0} were transboundary.`,
      `Recorded events per decade: ${Object.entries(decades).filter(([d]) => +d >= 1950).map(([d, c]) => `${d}s ${c}`).join(", ")} (2020s is a partial decade).`,
      `Linear trend 1950s–2010s: ${trend.slope >= 0 ? "+" : ""}${(trend.slope * 10).toFixed(1)} recorded events per decade, per decade (R² ${trend.r2.toFixed(2)}). Simple extrapolation suggests about ${fmt(trend.predict(2020))} events in the 2020s and ${fmt(trend.predict(2030))} in the 2030s. Caution: older events are under-recorded, so part of the rise reflects better observation.`,
      lives ? `Reported deaths summed across events with numbers: at least ${fmt(lives)}.` : "",
    ].filter(Boolean),
  };
});

/* ---------- Snow & ice time series (rasters) ---------- */
const TS_BBOX = [60.85, 15.95, 105.05, 39.32];
export const snowIceSeries = () => once("snowice", async () => {
  const W = 1100, H = 580, [x0, y0, x1, y1] = TS_BBOX;
  const R = 6371.0088, dLon = ((x1 - x0) / W) * (Math.PI / 180), dLat = (y1 - y0) / H;
  const rowArea = Array.from({ length: H }, (_, r) => {
    const lat2 = y1 - r * dLat, lat1 = lat2 - dLat;
    return R * R * dLon * Math.abs(Math.sin((lat2 * Math.PI) / 180) - Math.sin((lat1 * Math.PI) / 180));
  });
  const sld = (y) => `<StyledLayerDescriptor version="1.0.0" xmlns="http://www.opengis.net/sld"><NamedLayer><Name>${qualifiedName(geoserverYearLayer(y))}</Name><UserStyle><FeatureTypeStyle><Rule><RasterSymbolizer><ColorMap type="values"><ColorMapEntry color="#ff0000" quantity="2"/></ColorMap></RasterSymbolizer></Rule></FeatureTypeStyle></UserStyle></NamedLayer></StyledLayerDescriptor>`;
  const series = [];
  for (const y of TIMESERIES_YEARS) {
    const url = `${ENV.GEOSERVER_URL}/wms?SERVICE=WMS&REQUEST=GetMap&VERSION=1.1.1&LAYERS=${encodeURIComponent(qualifiedName(geoserverYearLayer(y)))}&FORMAT=image/png&TRANSPARENT=true&WIDTH=${W}&HEIGHT=${H}&SRS=EPSG:4326&BBOX=${TS_BBOX.join(",")}&SLD_BODY=${encodeURIComponent(sld(y))}`;
    const blob = await (await fetch(url)).blob();
    const bmp = await createImageBitmap(blob);
    const canvas = new OffscreenCanvas(W, H);
    const g = canvas.getContext("2d");
    g.drawImage(bmp, 0, 0);
    const d = g.getImageData(0, 0, W, H).data;
    let area = 0;
    for (let r = 0; r < H; r++) for (let x = 0; x < W; x++) if (d[(r * W + x) * 4 + 3] > 128) area += rowArea[r];
    series.push({ x: y, y: area });
  }
  const trend = linearTrend(series);
  const first = series[0], last = series[series.length - 1];
  const max = series.reduce((a, b) => (b.y > a.y ? b : a)), min = series.reduce((a, b) => (b.y < a.y ? b : a));
  const sc = scenarioAnalysis(series, { horizon: 2040 });
  const proj = [2030, 2035, 2040].map((x) => { const e = sc.at(x); return { x, y: e.central, lo: e.lower, hi: e.upper, rangeLo: e.rangeLo, rangeHi: e.rangeHi }; });
  return {
    series, trend, projections: proj,
    lines: [
      `Snow & ice cover measured from the portal's yearly GeoServer rasters (HKH window, approx. km², map resolution ~4 km): ${series.map((p) => `${p.x}: ${fmt(p.y)}`).join(", ")}.`,
      `Change ${first.x}→${last.x}: ${((100 * (last.y - first.y)) / first.y).toFixed(1)}%. Highest ${max.x} (${fmt(max.y)} km²), lowest ${min.x} (${fmt(min.y)} km²). Mean ${fmt(trend.mean)} km².`,
      `Linear trend: ${trend.slope >= 0 ? "+" : ""}${fmt(trend.slope)} km² per year, R² ${trend.r2.toFixed(2)} (${trend.r2 < 0.3 ? "weak — year-to-year snow variability dominates" : "moderate"}).`,
      `Robust trend (Sen's slope): ${sc.pctPerDecade >= 0 ? "+" : ""}${sc.pctPerDecade.toFixed(1)}%/decade, Mann–Kendall p=${sc.mk.p.toFixed(2)} (${sc.mk.significant ? "significant" : "not significant"}).`,
      `Expected (damped-trend scenarios, central with lower–upper; single-year natural range in brackets): ${proj.map((p) => `${p.x} ≈ ${fmt(p.y)} km² (${fmt(p.lo)}–${fmt(p.hi)}; any year ${fmt(p.rangeLo)}–${fmt(p.rangeHi)})`).join("; ")}. Statistical extrapolation from 11 years of maps, not a climate model.`,
    ],
  };
});

/* ---------- Other vector layers ---------- */
const simpleStats = {
  glaciers: () => once("glaciers", async () => {
    const all = await wfsJson("glaciers", { propertyName: "glac_id,line_type,db_area,anlys_id,anlys_time,glac_name", count: 100000 });
    const g = dedupeGlaciers(all);
    const areas = g.latest.map((r) => Number(r.db_area) || 0);
    const total = areas.reduce((a, b) => a + b, 0);
    const big = areas.filter((a) => a > 20).length;
    const small = areas.filter((a) => a < 1).length;
    const c = g.change;
    return { lines: [
      `Glacier inventory on GeoServer: ${fmt(g.latest.length)} unique glaciers (latest survey of each; internal-rock and lake outlines excluded), total area ≈ ${fmt(total)} km².`,
      `${fmt(small)} glaciers (${((100 * small) / g.latest.length).toFixed(0)}%) are smaller than 1 km² — small glaciers react fastest to warming and are the most likely to disappear first. ${fmt(big)} glaciers are larger than 20 km²; the largest is ≈ ${fmt(Math.max(...areas))} km².`,
      c.n ? `Repeat surveys: ${fmt(c.n)} glaciers larger than 5 km² were mapped twice (median ${c.medianYears} years apart); ${c.shrunkPct.toFixed(0)}% got smaller, median change ${c.pctPerYear.toFixed(2)}% per year.${c.examples.length ? ` Examples: ${c.examples.join("; ")}.` : ""} Caution: surveys were digitised by different teams, so part of the difference reflects mapping method, not only real ice loss — use published projections (ICIMOD) for the future.` : "",
    ].filter(Boolean) };
  }),
  basins: () => once("basins", async () => {
    const rows = await wfsJson("basins", { propertyName: "NAME,LAEA_HA" });
    const top = rows.filter((r) => r.NAME !== "Void").sort((a, b) => (b.LAEA_HA || 0) - (a.LAEA_HA || 0)).slice(0, 6);
    return { lines: [`${rows.length} river basins on GeoServer. Largest by area: ${top.map((r) => `${r.NAME} (${fmt((r.LAEA_HA || 0) / 100)} km²)`).join(", ")}.`] };
  }),
  rivers: () => once("rivers", async () => {
    const rows = await wfsJson("rivers", { propertyName: "NAME,KILOMETERS" });
    const top = rows.sort((a, b) => b.KILOMETERS - a.KILOMETERS).slice(0, 6);
    return { lines: [`${rows.length} rivers on GeoServer. Longest: ${top.map((r) => `${r.NAME} (${fmt(r.KILOMETERS)} km)`).join(", ")}.`] };
  }),
  "mountain-ranges": () => once("ranges", async () => {
    const rows = await wfsJson("MountainRanges", { propertyName: "Name,Country" });
    const pk = rows.filter((r) => /Pakistan/.test(r.Country || ""));
    return { lines: [`${fmt(rows.length)} mountain ranges on GeoServer; ${pk.length} include Pakistan: ${pk.map((r) => r.Name).slice(0, 10).join(", ")}.`] };
  }),
};

/**
 * Text block for the AI: knowledge + live statistics for one layer.
 * Never throws — if GeoServer is unreachable the knowledge base is still returned.
 */
export async function getLayerInsights(layerId) {
  const def = getLayer(layerId);
  if (!def) return null;
  const kb = getKnowledge(layerId);
  let live = [];
  let note = "";
  try {
    if (layerId === "glof") live = (await glofStats()).lines;
    else if (layerId.startsWith("glacier-")) live = (await snowIceSeries()).lines;
    else if (simpleStats[layerId]) live = (await simpleStats[layerId]()).lines;
    // MODIS / SMAP: quote the long-term trend analysis from the Snow Trends page if it has been run.
    const trendKey = layerId === "smap-snow-mass" || layerId === "snow-water-equivalent" ? "smap" : layerId.startsWith("snow-cover") ? "modis" : null;
    const saved = trendKey && readSummary(trendKey);
    if (saved) live = [...live, ...saved.split("\n").filter((l) => l.startsWith("- ")).map((l) => l.slice(2))];
  } catch {
    note = "(Live statistics could not be computed — GeoServer was not reachable.)";
  }
  const out = [`### Layer: ${def.name} (source: ${def.source})`, def.description];
  if (kb?.about) out.push(`About: ${kb.about}`);
  if (live.length) out.push("Live statistics computed from the portal's data:", ...live.map((l) => `- ${l}`));
  if (note) out.push(note);
  if (kb?.facts?.length) out.push("Published facts:", ...kb.facts.map((f) => `- ${f}`));
  if (kb?.outlook?.length) out.push("Published future projections:", ...kb.outlook.map((f) => `- ${f}`));
  if (kb?.ndma) out.push(`NDMA relevance: ${kb.ndma}`);
  return { text: out.join("\n"), live, kb, def };
}
