/**
 * 7-day weather forecasts for GLOF early warning.
 * Primary: MET Norway Locationforecast (free, global, no key). Fallback: Open-Meteo.
 * Results are cached for 30 minutes to respect the providers' fair-use terms.
 */
const TTL = 30 * 60 * 1000;
const cache = new Map();
const TZ_OFFSET_H = 5; // Pakistan Standard Time (UTC+5) for daily grouping

const localDate = (iso) => new Date(new Date(iso).getTime() + TZ_OFFSET_H * 3600e3).toISOString().slice(0, 10);

async function metNo(lat, lon, signal) {
  const r = await fetch(`https://api.met.no/weatherapi/locationforecast/2.0/compact?lat=${lat.toFixed(4)}&lon=${lon.toFixed(4)}`, { signal });
  if (!r.ok) throw new Error(`MET Norway ${r.status}`);
  const j = await r.json();
  const days = {};
  for (const t of j.properties.timeseries) {
    const d = localDate(t.time);
    const day = (days[d] ||= { date: d, tmax: -Infinity, tmin: Infinity, precip: 0 });
    const temp = t.data.instant.details.air_temperature;
    day.tmax = Math.max(day.tmax, temp);
    day.tmin = Math.min(day.tmin, temp);
    // Hourly steps carry next_1_hours; later 6-hourly steps carry next_6_hours — never both counted.
    day.precip += t.data.next_1_hours?.details?.precipitation_amount ?? t.data.next_6_hours?.details?.precipitation_amount ?? 0;
  }
  return { source: "MET Norway", gridElev: j.geometry.coordinates[2], days: Object.values(days).slice(0, 7) };
}

async function openMeteo(lat, lon, signal) {
  const r = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&daily=temperature_2m_max,temperature_2m_min,precipitation_sum&forecast_days=7&timezone=Asia%2FKarachi`, { signal });
  if (!r.ok) throw new Error(`Open-Meteo ${r.status}`);
  const j = await r.json();
  return {
    source: "Open-Meteo", gridElev: j.elevation,
    days: j.daily.time.map((date, i) => ({ date, tmax: j.daily.temperature_2m_max[i], tmin: j.daily.temperature_2m_min[i], precip: j.daily.precipitation_sum[i] })),
  };
}

/** { source, gridElev, days: [{ date, tmax, tmin, precip }] } — throws only if both providers fail. */
export async function getForecast(lat, lon, { signal } = {}) {
  const key = `${lat.toFixed(2)},${lon.toFixed(2)}`;
  const hit = cache.get(key);
  if (hit && Date.now() - hit.t < TTL) return hit.v;
  let v;
  try { v = await metNo(lat, lon, signal); } catch (e) {
    if (e?.name === "AbortError") throw e;
    v = await openMeteo(lat, lon, signal);
  }
  v.days.forEach((d) => { d.precip = Math.round(d.precip * 10) / 10; });
  cache.set(key, { t: Date.now(), v });
  return v;
}

/** Temperature corrected from the forecast grid height to the lake's height (standard lapse rate 6.5 °C/km). */
export const lapseAdjust = (temp, gridElev, siteElev) =>
  Number.isFinite(gridElev) && Number.isFinite(siteElev) ? temp - (6.5 * (siteElev - gridElev)) / 1000 : temp;
