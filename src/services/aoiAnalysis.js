/**
 * Area-of-interest analysis: everything the portal knows about a polygon the user draws.
 * GLOF events inside, glaciers intersecting (GeoServer CQL), snow & ice cover per year inside
 * (raster pixels masked to the polygon) and the 7-day weather at its centre.
 */
import { api } from "./api";
import { ENV } from "../config/env";
import { getWFSUrl, qualifiedName } from "./geoServer";
import { glofRows, linearTrend, dedupeGlaciers } from "./layerInsights";
import { getForecast } from "./weather";
import { TIMESERIES_YEARS, geoserverYearLayer } from "../components/map/mapLayers";
import { polygonArea } from "../components/map/mapUtils";

const fmt = (n) => Math.round(n).toLocaleString("en-US");

export function pointInPolygon([x, y], ring) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i], [xj, yj] = ring[j];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

async function glaciersIn(ring) {
  const wkt = `SRID=4326;POLYGON((${[...ring, ring[0]].map(([x, y]) => `${x.toFixed(5)} ${y.toFixed(5)}`).join(", ")}))`;
  const { data } = await api.get(getWFSUrl(), {
    params: { service: "WFS", version: "1.1.0", request: "GetFeature", typeName: qualifiedName("glaciers"), outputFormat: "application/json", propertyName: "glac_id,line_type,db_area,anlys_id,anlys_time,glac_name", maxFeatures: 25000, CQL_FILTER: `INTERSECTS(the_geom, ${wkt})` },
    timeout: 60000,
  });
  const raw = (data.features || []).map((f) => f.properties);
  const { latest: rows, change } = dedupeGlaciers(raw);
  const areas = rows.map((r) => Number(r.db_area) || 0).sort((a, b) => b - a);
  const named = [...new Set(rows.filter((r) => r.glac_name && r.glac_name !== "None").sort((a, b) => b.db_area - a.db_area).map((r) => r.glac_name))].slice(0, 5);
  return { count: rows.length, area: areas.reduce((a, b) => a + b, 0), largest: areas[0] || 0, named, change, capped: raw.length >= 25000 };
}

async function snowIceIn(ring) {
  const xs = ring.map((p) => p[0]), ys = ring.map((p) => p[1]);
  const bb = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
  const W = 420, H = Math.max(40, Math.round((W * (bb[3] - bb[1])) / ((bb[2] - bb[0]) * Math.cos((((bb[1] + bb[3]) / 2) * Math.PI) / 180))));
  const R = 6371.0088, dLon = ((bb[2] - bb[0]) / W) * (Math.PI / 180), dLat = (bb[3] - bb[1]) / H;
  // Pre-compute which pixels are inside the polygon, and each row's pixel area.
  const mask = new Uint8Array(W * H);
  const rowArea = new Float64Array(H);
  for (let r = 0; r < H; r++) {
    const lat2 = bb[3] - r * dLat, lat1 = lat2 - dLat;
    rowArea[r] = R * R * dLon * Math.abs(Math.sin((lat2 * Math.PI) / 180) - Math.sin((lat1 * Math.PI) / 180));
    for (let c = 0; c < W; c++) mask[r * W + c] = pointInPolygon([bb[0] + (c + 0.5) * ((bb[2] - bb[0]) / W), lat2 - dLat / 2], ring) ? 1 : 0;
  }
  const sld = (y) => `<StyledLayerDescriptor version="1.0.0" xmlns="http://www.opengis.net/sld"><NamedLayer><Name>${qualifiedName(geoserverYearLayer(y))}</Name><UserStyle><FeatureTypeStyle><Rule><RasterSymbolizer><ColorMap type="values"><ColorMapEntry color="#ff0000" quantity="2"/></ColorMap></RasterSymbolizer></Rule></FeatureTypeStyle></UserStyle></NamedLayer></StyledLayerDescriptor>`;
  const series = await Promise.all(TIMESERIES_YEARS.map(async (y) => {
    const url = `${ENV.GEOSERVER_URL}/wms?SERVICE=WMS&REQUEST=GetMap&VERSION=1.1.1&LAYERS=${encodeURIComponent(qualifiedName(geoserverYearLayer(y)))}&FORMAT=image/png&TRANSPARENT=true&WIDTH=${W}&HEIGHT=${H}&SRS=EPSG:4326&BBOX=${bb.join(",")}&SLD_BODY=${encodeURIComponent(sld(y))}`;
    const bmp = await createImageBitmap(await (await fetch(url)).blob());
    const c = new OffscreenCanvas(W, H);
    const g = c.getContext("2d");
    g.drawImage(bmp, 0, 0);
    const d = g.getImageData(0, 0, W, H).data;
    let area = 0;
    for (let i = 0; i < W * H; i++) if (mask[i] && d[i * 4 + 3] > 128) area += rowArea[Math.floor(i / W)];
    return { x: y, y: area };
  }));
  return { series, trend: linearTrend(series) };
}

export async function analyseArea(points) {
  const ring = points.map(([x, y]) => [x, y]);
  const area = polygonArea(ring) / 1e6;
  const cx = ring.reduce((s, p) => s + p[0], 0) / ring.length, cy = ring.reduce((s, p) => s + p[1], 0) / ring.length;

  const [glofR, glacR, snowR, wxR] = await Promise.allSettled([
    glofRows().then((rows) => rows.filter((r) => Number(r.Lon_lake) && pointInPolygon([Number(r.Lon_lake), Number(r.Lat_lake)], ring))),
    glaciersIn(ring),
    snowIceIn(ring),
    getForecast(cy, cx),
  ]);

  const res = { area, center: [cx, cy] };
  const lines = [`## Area analysis (user-drawn polygon, ${fmt(area)} km², centre ${cy.toFixed(3)}°N ${cx.toFixed(3)}°E)`];

  if (glofR.status === "fulfilled") {
    const ev = glofR.value;
    const types = {}; ev.forEach((r) => { types[r.Lake_type] = (types[r.Lake_type] || 0) + 1; });
    const years = ev.map((r) => Number(r.Year_exact) || Number(r.Year_appro)).filter(Boolean);
    const names = [...new Set(ev.map((r) => r.Glacier_na).filter((n) => n && n !== "NA"))].slice(0, 6);
    res.glof = { count: ev.length, types: Object.entries(types).sort((a, b) => b[1] - a[1]), latest: years.length ? Math.max(...years) : null, names };
    lines.push(`- Recorded GLOF events inside: ${ev.length}${ev.length ? ` (lake types: ${res.glof.types.map(([k, v]) => `${k} ${v}`).join(", ")}; most recent ${res.glof.latest}; glaciers involved: ${names.join(", ")})` : ""}.`);
  }
  if (glacR.status === "fulfilled") {
    res.glaciers = glacR.value;
    const ch = glacR.value.change;
    lines.push(`- Glaciers touching the area: ${fmt(glacR.value.count)}${glacR.value.capped ? "+" : ""} (latest survey each), total glacier area ≈ ${fmt(glacR.value.area)} km² (whole glaciers, including parts outside the polygon); largest ≈ ${fmt(glacR.value.largest)} km²${glacR.value.named.length ? `; named: ${glacR.value.named.join(", ")}` : ""}.`);
    if (ch.n) lines.push(`- Repeat surveys here: ${fmt(ch.n)} glaciers >5 km² mapped twice (median ${ch.medianYears} yrs apart): ${fmt(ch.before)} → ${fmt(ch.after)} km² (${ch.pct.toFixed(1)}%); ${ch.shrunkPct.toFixed(0)}% shrank, median ${ch.pctPerYear.toFixed(2)}%/yr.${ch.examples.length ? ` ${ch.examples.join("; ")}.` : ""} (Survey methods differ, so treat as indicative.)`);
  }
  if (snowR.status === "fulfilled") {
    res.snow = snowR.value;
    const s = snowR.value.series;
    lines.push(`- Snow & ice cover inside the area by year (km²): ${s.map((p) => `${p.x} ${fmt(p.y)}`).join(", ")}. Trend ${snowR.value.trend.slope >= 0 ? "+" : ""}${fmt(snowR.value.trend.slope)} km²/yr (R² ${snowR.value.trend.r2.toFixed(2)}).`);
  }
  if (wxR.status === "fulfilled") {
    res.weather = wxR.value;
    lines.push(`- 7-day forecast at the centre (${wxR.value.source}, grid ${fmt(wxR.value.gridElev)} m): max temps ${wxR.value.days.map((d) => d.tmax.toFixed(0)).join("/")} °C, rain ${wxR.value.days.map((d) => d.precip).join("/")} mm.`);
  }
  res.failed = [glofR, glacR, snowR, wxR].filter((r) => r.status === "rejected").length;
  res.text = lines.join("\n");
  return res;
}
