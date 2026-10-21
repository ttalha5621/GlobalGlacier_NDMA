/**
 * Multi-colour cartography for NDMA GeoServer layers.
 * Styles are sent with each WMS request (SLD_BODY), so GeoServer itself is unchanged.
 * Each style also defines its legend, so the Legend panel always matches the map.
 *
 * Attribute fields were taken from the live layers (WFS DescribeFeature on 172.18.1.70).
 */

const FALLBACK = "#64748b";

/* Basins — one colour per major HKH basin, other basins muted. */
const BASIN_COLORS = {
  "Indus": "#3b82f6",
  "Ganges-Brahmaputra": "#10b981",
  "Amu Darya": "#f59e0b",
  "Tarim (Yarkand)": "#a855f7",
  "Helmand": "#f97316",
  "Syr Darya": "#eab308",
  "Yangtze": "#06b6d4",
  "Hwang Ho": "#ef4444",
  "Mekong": "#ec4899",
  "Salween": "#84cc16",
  "Irrawaddy": "#14b8a6",
  "Ili": "#6366f1",
  "Hari Rud": "#d946ef",
};

/* GLOF events — colour by lake type (field Lake_type). */
const LAKE_TYPE_COLORS = {
  "Moraine dammed": "#f97316",
  "Ice dammed": "#22d3ee",
  "Supraglacial": "#a78bfa",
  "Water pocket": "#3b82f6",
  "Landslide dammed": "#eab308",
  "Bedrock": "#94a3b8",
  "Thermokarst": "#10b981",
  "Unknown": "#f8fafc",
};

/* Glaciers — size classes on db_area (km²); breaks follow the data's quartiles/upper tail. */
const GLACIER_CLASSES = [
  { max: 0.25, color: "#cffafe", label: "< 0.25 km²" },
  { max: 1, color: "#67e8f9", label: "0.25 – 1 km²" },
  { max: 5, color: "#22d3ee", label: "1 – 5 km²" },
  { max: 20, color: "#0ea5e9", label: "5 – 20 km²" },
  { max: 100, color: "#2563eb", label: "20 – 100 km²" },
  { max: Infinity, color: "#7c3aed", label: "> 100 km²" },
];

/* Rivers — colour and width by length (KILOMETERS). */
const RIVER_CLASSES = [
  { max: 1000, color: "#a5f3fc", width: 1, label: "< 1,000 km" },
  { max: 2500, color: "#22d3ee", width: 1.6, label: "1,000 – 2,500 km" },
  { max: 4000, color: "#0ea5e9", width: 2.3, label: "2,500 – 4,000 km" },
  { max: Infinity, color: "#2563eb", width: 3.2, label: "> 4,000 km" },
];

/* Mountain ranges — 1,002 ranges, hue varies continuously with range ID. */
const RANGE_RAMP = ["#facc15", "#f97316", "#ef4444", "#ec4899", "#a855f7", "#6366f1", "#06b6d4", "#10b981"];

export const LAKE_TYPE_LEGEND = Object.entries(LAKE_TYPE_COLORS).map(([label, color]) => ({ label, color, shape: "point" }));

export const LAYER_STYLES = {
  basins: {
    kind: "polygon",
    fill: { recode: "NAME", map: BASIN_COLORS, fallback: FALLBACK }, fillOpacity: 0.55,
    stroke: "#e2e8f0", strokeWidth: 0.6, strokeOpacity: 0.5,
    legend: [...Object.entries(BASIN_COLORS).map(([label, color]) => ({ label, color })), { label: "Other basins", color: FALLBACK }],
  },
  glof: {
    kind: "point", size: 9,
    fill: { recode: "Lake_type", map: LAKE_TYPE_COLORS, fallback: "#f8fafc" }, stroke: "#0f172a", strokeWidth: 1,
    legend: Object.entries(LAKE_TYPE_COLORS).map(([label, color]) => ({ label, color, shape: "point" })),
    legendTitle: "Lake type",
  },
  glaciers: {
    kind: "polygon",
    fill: { categorize: "db_area", classes: GLACIER_CLASSES }, fillOpacity: 0.9,
    legend: GLACIER_CLASSES.map(({ label, color }) => ({ label, color })), legendTitle: "Glacier area",
  },
  rivers: {
    kind: "line",
    stroke: { categorize: "KILOMETERS", classes: RIVER_CLASSES },
    strokeWidth: { categorize: "KILOMETERS", classes: RIVER_CLASSES.map((c) => ({ ...c, color: c.width })) },
    legend: RIVER_CLASSES.map(({ label, color }) => ({ label, color, shape: "line" })), legendTitle: "River length",
  },
  "mountain-ranges": {
    kind: "polygon",
    fill: { interpolate: "MntnID", min: 1, max: 1002, ramp: RANGE_RAMP }, fillOpacity: 0.5,
    stroke: "#fef3c7", strokeWidth: 0.4, strokeOpacity: 0.35,
    legend: [{ label: "Colour varies by range", gradient: RANGE_RAMP }],
  },
  hkh: { kind: "polygon", fill: "#facc15", fillOpacity: 0.12, stroke: "#facc15", strokeWidth: 2.2, legend: [{ label: "HKH boundary", color: "#facc15", shape: "outline" }] },
  himalaya: { kind: "polygon", fill: "#60a5fa", fillOpacity: 0.38, stroke: "#93c5fd", strokeWidth: 1.4, legend: [{ label: "Himalaya", color: "#60a5fa" }] },
  hindukush: { kind: "polygon", fill: "#a78bfa", fillOpacity: 0.38, stroke: "#c4b5fd", strokeWidth: 1.4, legend: [{ label: "Hindu Kush", color: "#a78bfa" }] },
  karakoram: { kind: "polygon", fill: "#34d399", fillOpacity: 0.4, stroke: "#6ee7b7", strokeWidth: 1.4, legend: [{ label: "Karakoram", color: "#34d399" }] },
};

/** Yearly glacier/snow rasters: value 2 = glacier/snow class (127 = none) → one colour per year. */
export const rasterYearStyle = (color, year) => ({
  kind: "raster", values: [{ quantity: 2, color }],
  legend: [{ label: `Snow & ice ${year}`, color }],
});

/* ---------- SLD builder ---------- */
const L = (v) => `<ogc:Literal>${String(v).replace(/&/g, "&amp;").replace(/</g, "&lt;")}</ogc:Literal>`;
const P = (p) => `<ogc:PropertyName>${p}</ogc:PropertyName>`;

function expr(v) {
  if (v == null) return "";
  if (typeof v !== "object") return String(v);
  if (v.recode) {
    // Recode has no default → wrap so unmatched values fall back instead of rendering black.
    const pairs = Object.entries(v.map).map(([k, c]) => L(k) + L(c)).join("");
    return `<ogc:Function name="if_then_else"><ogc:Function name="isNull"><ogc:Function name="Recode">${P(v.recode)}${pairs}</ogc:Function></ogc:Function>${L(v.fallback)}<ogc:Function name="Recode">${P(v.recode)}${pairs}</ogc:Function></ogc:Function>`;
  }
  if (v.categorize) {
    const parts = v.classes.map((c, i) => (i === 0 ? L(c.color) : L(v.classes[i - 1].max) + L(c.color))).join("");
    return `<ogc:Function name="Categorize">${P(v.categorize)}${parts}</ogc:Function>`;
  }
  if (v.interpolate) {
    const n = v.ramp.length - 1;
    const stops = v.ramp.map((c, i) => L(v.min + ((v.max - v.min) * i) / n) + L(c)).join("");
    return `<ogc:Function name="Interpolate">${P(v.interpolate)}${stops}${L("color")}</ogc:Function>`;
  }
  return "";
}
const css = (name, v) => (v == null ? "" : `<CssParameter name="${name}">${expr(v)}</CssParameter>`);

function symbolizer(s) {
  if (s.kind === "polygon") {
    return `<PolygonSymbolizer><Fill>${css("fill", s.fill)}${css("fill-opacity", s.fillOpacity)}</Fill>${
      s.stroke ? `<Stroke>${css("stroke", s.stroke)}${css("stroke-width", s.strokeWidth ?? 1)}${css("stroke-opacity", s.strokeOpacity)}</Stroke>` : ""}</PolygonSymbolizer>`;
  }
  if (s.kind === "line") {
    return `<LineSymbolizer><Stroke>${css("stroke", s.stroke)}${css("stroke-width", s.strokeWidth ?? 1.5)}<CssParameter name="stroke-linecap">round</CssParameter></Stroke></LineSymbolizer>`;
  }
  if (s.kind === "point") {
    return `<PointSymbolizer><Graphic><Mark><WellKnownName>circle</WellKnownName><Fill>${css("fill", s.fill)}</Fill><Stroke>${css("stroke", s.stroke)}${css("stroke-width", s.strokeWidth)}</Stroke></Mark><Size>${s.size}</Size></Graphic></PointSymbolizer>`;
  }
  if (s.kind === "raster") {
    return `<RasterSymbolizer><ColorMap type="values">${s.values.map((v) => `<ColorMapEntry color="${v.color}" quantity="${v.quantity}"/>`).join("")}</ColorMap></RasterSymbolizer>`;
  }
  return "";
}

/** Full SLD document for a qualified layer name (workspace:layer). */
export function buildSld(qualifiedName, style) {
  return `<StyledLayerDescriptor version="1.0.0" xmlns="http://www.opengis.net/sld" xmlns:ogc="http://www.opengis.net/ogc"><NamedLayer><Name>${qualifiedName}</Name><UserStyle><FeatureTypeStyle><Rule>${symbolizer(style)}</Rule></FeatureTypeStyle></UserStyle></NamedLayer></StyledLayerDescriptor>`;
}
