/**
 * GLOF early-warning watch for Pakistan.
 * Sites = Pakistani lakes in the GeoServer GLOF inventory (grouped by lake), ranked by how often they burst.
 * Risk = transparent rule score from the 7-day forecast (heat at lake level, heavy rain) + history + season.
 * Advisory only — not an official NDMA / PMD warning.
 */
import { glofRows } from "./layerInsights";
import { getForecast, lapseAdjust } from "./weather";

const has = (v) => v && v !== "NA" && v !== "Unknown" && v !== "Unnamed";

export async function getGlofSites(limit = 15) {
  const rows = (await glofRows()).filter((r) => r.Country === "Pakistan" && Number(r.Lat_lake) && Number(r.Lon_lake));
  const groups = new Map();
  for (const r of rows) {
    const key = String(r.GL_ID || "").startsWith("GL") ? r.GL_ID : `${r.Glacier_na}|${r.Lake_name}|${Number(r.Lat_lake).toFixed(2)}`;
    const g = groups.get(key) || { key, events: 0, years: [], types: {}, rows: [] };
    g.events += 1;
    const y = Number(r.Year_exact) || Number(r.Year_appro);
    if (y) g.years.push(y);
    g.types[r.Lake_type] = (g.types[r.Lake_type] || 0) + 1;
    g.rows.push(r);
    groups.set(key, g);
  }
  return [...groups.values()].map((g) => {
    const r = g.rows[0];
    return {
      id: g.key,
      name: has(r.Lake_name) ? r.Lake_name : `${has(r.Glacier_na) ? r.Glacier_na : "Unnamed"} glacier lake`,
      glacier: has(r.Glacier_na) ? r.Glacier_na : "—",
      basin: r.River_Basi || "—", province: r.Province || "",
      lat: Number(r.Lat_lake), lon: Number(r.Lon_lake),
      elev: Number(r.Elev_lake) || null,
      events: g.events, lastYear: g.years.length ? Math.max(...g.years) : null,
      lakeType: Object.entries(g.types).sort((a, b) => b[1] - a[1])[0][0],
    };
  }).sort((a, b) => b.events - a.events || (b.lastYear || 0) - (a.lastYear || 0)).slice(0, limit);
}

/** Rule-based daily score. Returned reasons make every rating explainable. */
export function scoreDay(day, site, gridElev) {
  const lakeTmax = lapseAdjust(day.tmax, gridElev, site.elev);
  const month = Number(day.date.slice(5, 7));
  let score = 0;
  const reasons = [];
  if (lakeTmax >= 8) { score += 2; reasons.push(`very warm at the lake (${lakeTmax.toFixed(1)} °C)`); }
  else if (lakeTmax >= 3) { score += 1; reasons.push(`above-freezing melt at the lake (${lakeTmax.toFixed(1)} °C)`); }
  if (day.precip >= 20) { score += 2; reasons.push(`heavy rain ${day.precip} mm`); }
  else if (day.precip >= 8) { score += 1; reasons.push(`rain ${day.precip} mm`); }
  if (site.events >= 3) { score += 1; reasons.push(`lake has burst ${site.events}×`); }
  if (month >= 6 && month <= 9) { score += 1; reasons.push("peak GLOF season"); }
  return { ...day, lakeTmax, score, level: score >= 4 ? "high" : score >= 2 ? "moderate" : "low", reasons };
}

export async function runGlofWatch({ limit = 15, onProgress, signal } = {}) {
  const sites = await getGlofSites(limit);
  const out = [];
  const queue = [...sites];
  const worker = async () => {
    while (queue.length) {
      const site = queue.shift();
      try {
        const f = await getForecast(site.lat, site.lon, { signal });
        const days = f.days.map((d) => scoreDay(d, site, f.gridElev));
        const peak = days.reduce((a, b) => (b.score > a.score ? b : a), days[0]);
        out.push({ ...site, source: f.source, gridElev: f.gridElev, days, peak, level: peak.level });
      } catch (e) {
        if (e?.name === "AbortError") throw e;
        out.push({ ...site, error: true, days: [], level: "unknown" });
      }
      onProgress?.(out.length, sites.length);
    }
  };
  await Promise.all([worker(), worker(), worker()]);
  const order = { high: 0, moderate: 1, low: 2, unknown: 3 };
  return out.sort((a, b) => order[a.level] - order[b.level] || b.peak?.score - a.peak?.score || b.events - a.events);
}

/** Plain-text summary for the AI bulletin. */
export function watchToText(results) {
  return [
    "## GLOF early-warning watch (7-day forecast, Pakistan)",
    "Scoring: lake-level max temp ≥3 °C +1, ≥8 °C +2; daily rain ≥8 mm +1, ≥20 mm +2; lake burst ≥3 times +1; June–September +1. High ≥4, Moderate 2–3, Low 0–1.",
    ...results.filter((r) => !r.error).map((r) =>
      `- ${r.name} (glacier ${r.glacier}, ${r.basin} basin, ${r.elev ?? "?"} m, ${r.lakeType}, ${r.events} past events, last ${r.lastYear ?? "?"}): ${r.level.toUpperCase()} — peak ${r.peak.date} score ${r.peak.score} (${r.peak.reasons.join(", ") || "no triggers"}); 7-day lake-level max temps ${r.days.map((d) => d.lakeTmax.toFixed(0)).join("/")} °C, rain ${r.days.map((d) => d.precip).join("/")} mm. Forecast: ${r.source}.`),
  ].join("\n");
}
