/**
 * Long-term snow trends from NASA satellite data (GIBS imagery decoded through NASA's official colour maps).
 *  - MODIS Terra monthly snow cover % (since 2000)  → snow-covered area, km²
 *  - SMAP L4 daily snow mass (since 2015, mid-month) → snow water storage, km³
 * Values are cached in localStorage per region/month, so only new months are downloaded next time.
 */
import { seasonalTrendFit, theilSen, mannKendall, rollingMean, mean, senSlopeCI } from "../utils/stats";

const GIBS_WMS = "https://gibs.earthdata.nasa.gov/wms/epsg4326/best/wms.cgi";
const GIBS_WMTS_CAPS = "https://gibs.earthdata.nasa.gov/wmts/epsg4326/best/wmts.cgi?SERVICE=WMTS&REQUEST=GetCapabilities";
const R = 6371.0088;

export const REGIONS = {
  uib: { label: "Upper Indus Basin", bbox: [71.5, 32.5, 81.0, 37.2] },
  north: { label: "Gilgit-Baltistan & KP", bbox: [71.0, 34.0, 77.9, 37.1] },
  hkh: { label: "Hindu Kush Himalaya", bbox: [60.85, 26.0, 105.05, 39.32] },
};

export const DATASETS = {
  modis: {
    layer: "MODIS_Terra_L3_Snow_Cover_Monthly_Average_Pct", colormap: "https://gibs.earthdata.nasa.gov/colormaps/v1.3/MODIS_NDSI_Snow_Cover.xml",
    label: "Snow-covered area", unit: "km²", source: "NASA MODIS Terra monthly snow cover (MOD10CM)", monthly: true,
    nativeDeg: 0.05, // request images at the product's native grid — no wasted pixels
  },
  smap: {
    layer: "SMAP_L4_Snow_Mass", colormap: "https://gibs.earthdata.nasa.gov/colormaps/v1.3/SMAP_Snow_Mass.xml",
    label: "Snow water storage", unit: "km³", source: "NASA SMAP Level-4 snow mass (SPL4SMGP), 15th of each month", monthly: false,
    nativeDeg: 0.08, // ~9 km EASE grid
  },
};

/* ---------- NASA colour maps → value lookup ---------- */
const colormapCache = {};
async function loadColormap(url) {
  if (colormapCache[url]) return colormapCache[url];
  const doc = new DOMParser().parseFromString(await (await fetch(url)).text(), "text/xml");
  const entries = [...doc.getElementsByTagName("ColorMapEntry")].map((e) => {
    const [r, g, b] = e.getAttribute("rgb").split(",").map(Number);
    const raw = e.getAttribute("value") || "";
    const nums = (raw.match(/-?\d+(\.\d+)?/g) || []).map(Number);
    let value = null;
    if (nums.length === 1 && nums[0] > -9000) value = nums[0];
    if (nums.length >= 2) value = (nums[0] + (Number.isFinite(nums[1]) ? nums[1] : nums[0])) / 2;
    return { r, g, b, value, transparent: e.getAttribute("transparent") === "true" };
  }).filter((e) => !e.transparent && e.value !== null);
  const exact = new Map(entries.map((e) => [(e.r << 16) | (e.g << 8) | e.b, e.value]));
  const near = new Map();
  const lookup = (r, g, b) => {
    const key = (r << 16) | (g << 8) | b;
    if (exact.has(key)) return exact.get(key);
    if (near.has(key)) return near.get(key);
    let best = null, bd = 40 * 40 * 3;
    for (const e of entries) { const d = (e.r - r) ** 2 + (e.g - g) ** 2 + (e.b - b) ** 2; if (d < bd) { bd = d; best = e.value; } }
    near.set(key, best);
    return best;
  };
  colormapCache[url] = lookup;
  return lookup;
}

/* ---------- Available dates (from NASA capabilities) ---------- */
let capsPromise = null;
const AVAIL_KEY = "ggp-gibs-availability-v1";
function availability() {
  if (capsPromise) return capsPromise;
  try {
    const hit = JSON.parse(localStorage.getItem(AVAIL_KEY) || "null");
    if (hit && Date.now() - hit.t < 864e5) return (capsPromise = Promise.resolve(hit.v));
  } catch { /* ignore */ }
  {
    capsPromise = fetch(GIBS_WMTS_CAPS).then((r) => r.text()).then((txt) => {
      const doc = new DOMParser().parseFromString(txt, "text/xml");
      const out = {};
      for (const l of doc.getElementsByTagName("Layer")) {
        const id = l.getElementsByTagNameNS("*", "Identifier")[0]?.textContent;
        if (!Object.values(DATASETS).some((d) => d.layer === id)) continue;
        out[id] = [...l.getElementsByTagNameNS("*", "Value")].map((v) => v.textContent.split("/").slice(0, 2));
      }
      try { localStorage.setItem(AVAIL_KEY, JSON.stringify({ t: Date.now(), v: out })); } catch { /* ignore */ }
      return out;
    }).catch((e) => { capsPromise = null; throw e; });
  }
  return capsPromise;
}

const inRanges = (date, ranges) => ranges.some(([a, b]) => date >= a && date <= b);
async function datesFor(key) {
  const ds = DATASETS[key];
  const ranges = (await availability())[ds.layer] || [];
  if (!ranges.length) return [];
  const first = ranges[0][0], last = ranges[ranges.length - 1][1];
  const out = [];
  for (let d = new Date(`${first.slice(0, 7)}-01T00:00:00Z`); d.toISOString().slice(0, 10) <= last; d.setUTCMonth(d.getUTCMonth() + 1)) {
    const month = d.toISOString().slice(0, 7);
    const date = ds.monthly ? `${month}-01` : `${month}-15`;
    if (inRanges(date, ranges)) out.push(date);
  }
  return out;
}

/* ---------- One image → one value ---------- */
function rowAreas(bbox, W, H) {
  const [, s, , n] = bbox;
  const dLon = ((bbox[2] - bbox[0]) / W) * (Math.PI / 180), dLat = (n - s) / H;
  return Array.from({ length: H }, (_, r) => {
    const lat2 = n - r * dLat, lat1 = lat2 - dLat;
    return R * R * dLon * Math.abs(Math.sin((lat2 * Math.PI) / 180) - Math.sin((lat1 * Math.PI) / 180));
  });
}

async function measure(key, region, date, lookup) {
  const ds = DATASETS[key];
  const { bbox } = REGIONS[region];
  const W = Math.min(480, Math.max(80, Math.round((bbox[2] - bbox[0]) / ds.nativeDeg)));
  const H = Math.max(40, Math.round((W * (bbox[3] - bbox[1])) / (bbox[2] - bbox[0])));
  const url = `${GIBS_WMS}?SERVICE=WMS&REQUEST=GetMap&VERSION=1.1.1&LAYERS=${ds.layer}&STYLES=&FORMAT=image/png&TRANSPARENT=true&WIDTH=${W}&HEIGHT=${H}&SRS=EPSG:4326&BBOX=${bbox.join(",")}&TIME=${date}`;
  const res = await fetch(url);
  if (!(res.headers.get("content-type") || "").includes("image")) throw new Error("not image");
  const bmp = await createImageBitmap(await res.blob());
  const c = new OffscreenCanvas(W, H);
  const g = c.getContext("2d", { willReadFrequently: true });
  g.drawImage(bmp, 0, 0);
  const d = g.getImageData(0, 0, W, H).data;
  const areas = rowAreas(bbox, W, H);
  let total = 0;
  for (let r = 0; r < H; r++) for (let x = 0; x < W; x++) {
    const i = (r * W + x) * 4;
    if (d[i + 3] < 128) continue; // transparent = no snow / no data
    const v = lookup(d[i], d[i + 1], d[i + 2]);
    if (v === null || v < 0) continue;
    total += key === "modis" ? (Math.min(100, v) / 100) * areas[r] : v * areas[r] * 1e-6; // km² | km³ (mm × km² × 1e-6)
  }
  return total;
}

/* ---------- Cache ---------- */
const cacheKey = (key, region) => `ggp-trend-v2:${key}:${region}`; // v2: native-resolution sampling
const readCache = (k) => { try { return JSON.parse(localStorage.getItem(k) || "{}"); } catch { return {}; } };
const writeCache = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* ignore */ } };

/** Download (or read from cache) the full monthly series for one dataset and region. */
export async function loadSeries(key, region, { onProgress, signal } = {}) {
  const [dates, lookup] = await Promise.all([datesFor(key), loadColormap(DATASETS[key].colormap)]);
  const ck = cacheKey(key, region);
  const cache = readCache(ck);
  const meta = cache.__meta || {};
  const latestMonth = dates.at(-1)?.slice(0, 7);
  // Past months never change; the newest month is re-checked at most once a day.
  const stale = (d) => d.slice(0, 7) === latestMonth && Date.now() - (meta.latestFetched || 0) > 864e5;
  const todo = dates.filter((d) => cache[d] === undefined || stale(d));
  let done = dates.length - todo.length;
  onProgress?.(done, dates.length);
  const queue = [...todo];
  const fetchOne = async (date) => {
    // NASA GIBS occasionally throttles bursts (the error reply has no CORS header) — back off and retry.
    for (let attempt = 0; attempt < 3; attempt++) {
      if (signal?.aborted) return undefined;
      try { return await measure(key, region, date, lookup); } catch { await new Promise((r) => setTimeout(r, 500 * 2 ** attempt)); }
    }
    return undefined;
  };
  const worker = async () => {
    while (queue.length) {
      if (signal?.aborted) return;
      const date = queue.shift();
      const v = await fetchOne(date);
      if (v !== undefined) cache[date] = v;
      done += 1;
      onProgress?.(done, dates.length);
      if (done % 40 === 0) writeCache(ck, cache); // save progress so an interrupted run resumes
    }
  };
  await Promise.all(Array.from({ length: 6 }, worker));
  if (todo.some((d) => d.slice(0, 7) === latestMonth)) meta.latestFetched = Date.now();
  cache.__meta = meta;
  writeCache(ck, cache);
  return dates.filter((d) => cache[d] !== undefined).map((d) => ({ date: d, t: Number(d.slice(0, 4)) + (Number(d.slice(5, 7)) - 0.5) / 12, y: cache[d] }));
}

export const isCached = (key, region) => Object.keys(readCache(cacheKey(key, region))).length > 24;

/* ---------- Analysis ---------- */
export const HORIZON = 2038; // projection end (≥ 12 years ahead)
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** Seasonal categories analysed for each dataset. `winter` = Oct–Jun season labelled by its end year. */
export const METRICS = {
  modis: [
    { id: "annual", label: "Annual mean", months: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], agg: "mean", min: 11, note: "Average snow-covered area over the whole year." },
    { id: "winter", label: "Winter peak (Dec–Mar)", months: [12, 1, 2, 3], agg: "max", min: 3, winter: true, note: "Largest monthly snow extent of each winter." },
    { id: "spring", label: "Spring melt season (Apr–Jun)", months: [4, 5, 6], agg: "mean", min: 3, note: "Snow left during the main melt season — drives spring–early summer river flow." },
    { id: "late", label: "Late-summer ice (Aug–Oct)", months: [8, 9, 10], agg: "mean", min: 3, note: "What remains after seasonal melt — mostly glacier ice and permanent snow." },
  ],
  smap: [
    { id: "peak", label: "Winter peak storage", months: [10, 11, 12, 1, 2, 3, 4, 5, 6], agg: "max", min: 7, winter: true, note: "Most water stored in the snowpack during each winter." },
    { id: "spring", label: "Spring melt-season storage (Apr–Jun)", months: [4, 5, 6], agg: "mean", min: 3, note: "Snow water still available to melt in spring — feeds the Indus." },
    { id: "annual", label: "Water-year mean storage (Oct–Sep)", months: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], agg: "mean", min: 10, winter: true, note: "Average snow water stored over each hydrological year (October–September, labelled by end year)." },
  ],
};

/**
 * Damped-trend extrapolation (Gardner & McKenzie): the yearly change decays by `phi` each year, so short or noisy
 * records cannot run away linearly. Long records keep most of their trend (phi≈0.97), short ones are damped harder.
 */
export const dampingFor = (n) => (n >= 20 ? 0.97 : n >= 14 ? 0.93 : 0.87);
const cumDamped = (h, phi) => (h <= 0 ? h : (phi * (1 - phi ** h)) / (1 - phi));
const Z90 = 1.645; // two-sided 90% normal quantile
/** Central slope is shrunk towards "no change" when the trend is not statistically significant. */
const SHRINK_NS = 0.5;

/**
 * Trend + three data-driven scenarios (Sen's slope and its 90% confidence bounds), all anchored at the latest fitted level.
 * `at(x)` also returns the natural year-to-year range (rangeLo/rangeHi): scenario bounds widened by the 90% spread of the
 * observed values around the trend, i.e. where an individual future year could plausibly fall.
 * `step` = spacing of the x values (1 for yearly data, 10 for per-decade counts) so damping is applied per step.
 */
export function scenarioAnalysis(points, { step = 1, horizon = HORIZON } = {}) {
  const ts = theilSen(points);
  const ci = senSlopeCI(points);
  const mk = mannKendall(points.map((p) => p.y));
  const xLast = points.at(-1).x;
  const phi = dampingFor(points.length);
  // Sen slope through the centroid (mean x, mean y) so the starting level is consistent with the mean-based baseline.
  const anchor = Math.max(0, mean(points.map((p) => p.y)) + ci.slope * (xLast - mean(points.map((p) => p.x))));
  const lo = Math.min(ci.lo, ci.hi), hi = Math.max(ci.lo, ci.hi);
  const centralSlope = Math.min(hi, Math.max(lo, ci.slope * (mk.significant ? 1 : SHRINK_NS)));
  const line = (slope) => (x) => Math.max(0, anchor + slope * step * cumDamped((x - xLast) / step, phi));
  const scen = { lower: line(lo), central: line(centralSlope), upper: line(hi) };
  const xMean = mean(points.map((p) => p.x)), yMean = mean(points.map((p) => p.y));
  const fitted = (x) => yMean + ci.slope * (x - xMean);
  const noise = Math.sqrt(mean(points.map((p) => (p.y - fitted(p.x)) ** 2)));
  const base = points.length >= 15 ? points.slice(0, 10) : points.slice(0, Math.max(3, Math.ceil(points.length / 2)));
  const baseline = mean(base.map((p) => p.y));
  const pct = (v) => (baseline ? (100 * (v - baseline)) / baseline : 0);
  const at = (x) => {
    const lower = scen.lower(x), central = scen.central(x), upper = scen.upper(x);
    return { x, central, lower, upper, rangeLo: Math.max(0, lower - Z90 * noise), rangeHi: upper + Z90 * noise };
  };
  return {
    points, ts, ci, mk, anchor, xLast, scen, phi, centralSlope, fitted, noise, baseline, baseYears: [base[0].x, base.at(-1).x],
    recent: mean(points.slice(-5).map((p) => p.y)),
    pctPerDecade: baseline ? (1000 * ci.slope) / baseline : 0,
    pctPerDecadeLo: baseline ? (1000 * lo) / baseline : 0,
    pctPerDecadeHi: baseline ? (1000 * hi) / baseline : 0,
    projections: [2030, 2035, horizon].map(at), at, pct,
  };
}

function aggregate(series, metric) {
  const groups = {};
  series.forEach((p) => {
    const y = Number(p.date.slice(0, 4)), m = Number(p.date.slice(5, 7));
    if (!metric.months.includes(m)) return;
    const year = metric.winter && m >= 10 ? y + 1 : y;
    (groups[year] ||= []).push(p.y);
  });
  return Object.entries(groups)
    .filter(([, v]) => v.length >= metric.min)
    .map(([y, v]) => ({ x: Number(y), y: metric.agg === "max" ? Math.max(...v) : mean(v) }))
    .sort((a, b) => a.x - b.x);
}

export function analyseSeries(series, key) {
  // 1) Seasonal categories → each with its own trend and scenarios.
  const metrics = METRICS[key].map((m) => {
    const pts = aggregate(series, m);
    return pts.length >= 6 ? { ...m, ...scenarioAnalysis(pts) } : null;
  }).filter(Boolean);

  // 2) Month-by-month trends (which months are changing, and how fast).
  const years = [...new Set(series.map((p) => Number(p.date.slice(0, 4))))].sort();
  const fullYears = years.filter((y) => series.filter((p) => p.date.startsWith(String(y))).length >= (key === "smap" ? 10 : 11)); // NASA archive has occasional missing months
  const recentYears = fullYears.slice(-5);
  const recentMid = mean(recentYears);
  const monthly = MONTHS.map((name, i) => {
    const pts = series.filter((p) => Number(p.date.slice(5, 7)) === i + 1).map((p) => ({ x: Number(p.date.slice(0, 4)), y: p.y }));
    const recentVals = pts.filter((p) => recentYears.includes(p.x)).map((p) => p.y);
    const recent = recentVals.length ? mean(recentVals) : null;
    if (pts.length < 6 || recent === null) return { name, month: i + 1, recent, sd: 0, slope: 0, lo: 0, hi: 0, mk: { p: 1, significant: false }, pctPerDecade: 0, earlyMean: null };
    const ci = senSlopeCI(pts);
    const mk = mannKendall(pts.map((p) => p.y));
    const early = pts.slice(0, Math.min(5, pts.length)).map((p) => p.y);
    const level = Math.max(1e-9, mean(pts.map((p) => p.y)));
    const xm = mean(pts.map((p) => p.x));
    const sd = Math.sqrt(mean(pts.map((p) => (p.y - (level + ci.slope * (p.x - xm))) ** 2)));
    return { name, month: i + 1, recent, earlyMean: mean(early), sd, slope: ci.slope, lo: Math.min(ci.lo, ci.hi), hi: Math.max(ci.lo, ci.hi), mk, pctPerDecade: (1000 * ci.slope) / level };
  });
  const phi = dampingFor(fullYears.length);
  const projectMonth = (m, t, which = "slope") => {
    if (m.recent === null) return null;
    const slope = which === "slope" ? Math.min(m.hi, Math.max(m.lo, m.slope * (m.mk.significant ? 1 : SHRINK_NS))) : m[which];
    return Math.max(0, m.recent + slope * cumDamped(t - recentMid, phi));
  };
  const projectedCycle = (year) => monthly.map((m) => ({ central: projectMonth(m, year), lower: projectMonth(m, year, "lo"), upper: projectMonth(m, year, "hi") }));

  // 3) Forward monthly path to the horizon using each month's own trend (so the seasonal shape evolves).
  const lastT = series.at(-1).t;
  const projection = [];
  for (let k = 1; ; k++) {
    const d = new Date(Date.UTC(Number(series.at(-1).date.slice(0, 4)), Number(series.at(-1).date.slice(5, 7)) - 1 + k, 15));
    const year = d.getUTCFullYear();
    if (year > HORIZON) break;
    const m = monthly[d.getUTCMonth()];
    const t = year + (d.getUTCMonth() + 0.5) / 12;
    if (m.recent === null) continue;
    const lo = projectMonth(m, t, "lo"), hi = projectMonth(m, t, "hi");
    projection.push({ t, y: projectMonth(m, t), lo, hi, vlo: Math.max(0, lo - Z90 * m.sd), vhi: hi + Z90 * m.sd });
  }
  // Projected 12-month running mean (continues the observed 12-month mean line → shows the direction of change).
  const joined = [...series.slice(-11).map((p) => ({ t: p.t, y: p.y })), ...projection];
  const projectionMean = projection.map((p, i) => ({ t: p.t, y: mean(joined.slice(i, i + 12).map((q) => q.y)) }));

  // Year-by-year expectations for every category.
  const firstYear = Math.floor(lastT) + 1;
  const expectations = [];
  for (let y = firstYear; y <= HORIZON; y++) expectations.push({ year: y, values: Object.fromEntries(metrics.map((mt) => [mt.id, mt.at(y)])) });

  // 4) Latest month vs its long-term same-month mean.
  const latest = series.at(-1);
  const same = series.filter((p) => p.date.slice(5, 7) === latest.date.slice(5, 7) && p.date !== latest.date).map((p) => p.y);
  const anomaly = same.length ? (100 * (latest.y - mean(same))) / Math.max(1e-9, mean(same)) : null;

  return {
    metrics, monthly, projection, projectionMean, expectations, projectedCycle, recentYears, lastT,
    roll: rollingMean(series, 12), seasonalFit: seasonalTrendFit(series),
    earlyYears: fullYears.slice(0, 5), latest, anomaly,
    period: [fullYears[0], fullYears.at(-1)],
  };
}

const f0 = (n) => Math.round(n).toLocaleString("en-US");
const f1 = (n) => n.toLocaleString("en-US", { maximumFractionDigits: 1 });

/** Plain-language summary used by the AI guide (also saved so layer outlooks can quote it). */
export function summarise(key, region, a) {
  const ds = DATASETS[key];
  const fmt = key === "smap" ? f1 : f0;
  const sig = (mk) => (mk.significant ? `significant, p=${mk.p.toFixed(3)}` : `not significant, p=${mk.p.toFixed(2)}`);
  return [
    `### ${ds.label} — ${REGIONS[region].label} (${ds.source}, ${a.period[0]}–${a.period[1]})`,
    `- Latest month ${a.latest.date.slice(0, 7)}: ${fmt(a.latest.y)} ${ds.unit}${a.anomaly !== null ? ` (${a.anomaly >= 0 ? "+" : ""}${a.anomaly.toFixed(0)}% vs that month's average)` : ""}.`,
    ...a.metrics.map((m) => `- ${m.label}: baseline ${m.baseYears[0]}–${m.baseYears[1]} ≈ ${fmt(m.baseline)} ${ds.unit}; trend ${m.pctPerDecade >= 0 ? "+" : ""}${m.pctPerDecade.toFixed(1)}%/decade (90% CI ${m.pctPerDecadeLo.toFixed(1)} to ${m.pctPerDecadeHi.toFixed(1)}; Mann–Kendall ${sig(m.mk)}). Scenarios for ${HORIZON}: lower ${fmt(m.at(HORIZON).lower)}, central ${fmt(m.at(HORIZON).central)} (${m.pct(m.at(HORIZON).central) >= 0 ? "+" : ""}${m.pct(m.at(HORIZON).central).toFixed(0)}% vs baseline), upper ${fmt(m.at(HORIZON).upper)} ${ds.unit}; 2030 central ${fmt(m.at(2030).central)}.`),
    `- Month-by-month trend (%/decade, * = significant): ${a.monthly.map((m) => `${m.name} ${m.pctPerDecade >= 0 ? "+" : ""}${m.pctPerDecade.toFixed(0)}${m.mk.significant ? "*" : ""}`).join(", ")}.`,
    `- Projected seasonal cycle ${HORIZON} (central) vs recent ${a.recentYears[0]}–${a.recentYears.at(-1)}: ${a.monthly.map((m, i) => (m.recent ? `${m.name} ${(100 * ((a.projectedCycle(HORIZON)[i].central ?? 0) - m.recent) / m.recent).toFixed(0)}%` : null)).filter(Boolean).join(", ")}.`,
    `- Method: Sen's slope with 90% confidence bounds gives lower/central/upper scenarios, extrapolated as a damped trend (phi ${a.metrics[0]?.phi ?? ""}; non-significant central trends halved) so short records cannot run away; statistical extrapolation of satellite observations, not a climate-model forecast.`,
  ].join("\n");
}

export const saveSummary = (key, text) => { try { localStorage.setItem(`ggp-trend-summary:${key}`, text); } catch { /* ignore */ } };
export const readSummary = (key) => { try { return localStorage.getItem(`ggp-trend-summary:${key}`); } catch { return null; } };
