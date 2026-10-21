/**
 * Central layer catalogue. Add a layer here and it appears in the layer panel,
 * legend, search, analytics and AI guide — no change to MapboxMap.jsx needed.
 *
 * Array order = draw order (first = bottom).
 *   provider: "geoserver" → built from VITE_GEOSERVER_URL + workspace
 *   provider: "wms"       → any external WMS endpoint (NASA GIBS, GLIMS)
 */
import { CATEGORY_COLORS } from "../../config/theme";
import { LAYER_STYLES, LAKE_TYPE_LEGEND, rasterYearStyle } from "./layerStyles";

const GIBS = "https://gibs.earthdata.nasa.gov/wms/epsg3857/best/wms.cgi";

export const LAYER_CATEGORIES = {
  cryosphere: { label: "Snow & Sea Ice", color: CATEGORY_COLORS.cryosphere },
  glaciers: { label: "Glaciers", color: CATEGORY_COLORS.glaciers },
  hazards: { label: "Hazards", color: CATEGORY_COLORS.hazards },
  hydrology: { label: "Hydrology", color: CATEGORY_COLORS.hydrology },
  boundaries: { label: "Regions & Ranges", color: CATEGORY_COLORS.boundaries },
  timeseries: { label: "Snow & Ice Time Series", color: CATEGORY_COLORS.timeseries },
};

const legendImg = (name) => ({ type: "image", url: `https://gibs.earthdata.nasa.gov/legends/${name}_H.png` });
const nasa = (id, name, wmsLayer, description, extra = {}) => ({
  id, name, description, category: "cryosphere", provider: "wms", source: "NASA GIBS",
  url: GIBS, wmsLayer, version: "1.3.0", opacity: 0.85, color: CATEGORY_COLORS.cryosphere,
  attribution: "NASA GIBS / EOSDIS", ...extra,
});

// Daily satellite layers: yesterday (UTC) is the latest complete day; "today" is still being acquired.
const YESTERDAY = new Date(Date.now() - 864e5).toISOString().slice(0, 10);

const gs = (id, name, layer, category, color, description, extra = {}) => ({
  id, name, description, category, provider: "geoserver", source: "NDMA GeoServer",
  layer, opacity: 0.75, color, vector: true, ...extra,
});

// Yearly snow & ice rasters. Shown as 2016–2026 on screen; each label loads the GeoServer layer one year
// earlier (2016 → layer "2015" … 2026 → layer "2025"), as in the original portal. One colour per year, old → new.
const YEAR_COLORS = ["#9e0142", "#d53e4f", "#f46d43", "#fdae61", "#fee08b", "#e6f598", "#abdda4", "#66c2a5", "#3288bd", "#5e4fa2", "#c026d3"];
export const TIMESERIES_YEARS = YEAR_COLORS.map((_, i) => 2016 + i); // display years
export const geoserverYearLayer = (displayYear) => String(displayYear - 1);
const yearLayers = YEAR_COLORS.map((color, i) => {
  const year = 2016 + i;
  return gs(`glacier-${year}`, `Snow & ice cover ${year}`, geoserverYearLayer(year), "timeseries", color,
    `Snow and glacier-ice cover mapped for ${year} across the Hindu Kush–Karakoram–Himalaya region (GeoServer raster, value 2 = snow/ice). Compare years to see change; seasonal snow makes single years vary a lot.`,
    { opacity: 0.85, year, vector: false, style: rasterYearStyle(color, year) });
});

export const MAP_LAYERS = [
  nasa("snow-depth-glaciated", "Snow Depth over Glaciers", "MERRA2_Snow_Depth_Over_Glaciated_Surface_Monthly",
    "Monthly MERRA-2 reanalysis of snow depth over glaciated surfaces worldwide (latest month NASA has published). Deeper blue/white indicates thicker snowpack.",
    { legend: legendImg("MERRA2_Snow_Depth_Over_Glaciated_Surface_Monthly"), timeLabel: "latest month" }),
  nasa("sea-ice-concentration", "Sea Ice Concentration", "GHRSST_L4_MUR_Sea_Ice_Concentration",
    "Daily GHRSST MUR fraction of ocean covered by sea ice (0–100%). Key indicator for Arctic and Antarctic change.",
    { legend: legendImg("GHRSST_Sea_Ice_Concentration"), timeLabel: "latest day", healthBbox: "-5009377.09,10018754.17,5009377.09,20037508.34" }),
  nasa("smap-snow-mass", "Snow Mass (SMAP, daily)", "SMAP_L4_Snow_Mass",
    "NASA SMAP Level-4 daily snow mass — the water stored in the snowpack (kg/m², equal to mm of water). Current, gap-free replacement for the older AMSR2 snow water equivalent.",
    { legend: legendImg("SMAP_Snow_Mass"), opacity: 0.7, timeLabel: "latest day" }),
  nasa("snow-water-equivalent", "Snow Water Equivalent (AMSR2, archive)", "AMSRU2_Snow_Water_Equivalent_Monthly",
    "Monthly AMSR2 snow water equivalent (mm), shown for February 2025 — the latest full winter in this archived product. Use Snow Mass (SMAP) for current conditions.",
    { time: "2025-02-01", timeLabel: "Feb 2025", legend: legendImg("AMSR_Snow_Water_Equivalent") }),
  nasa("snow-cover-8day", "Snow Cover (MODIS, 8-day)", "MODIS_Terra_L3_Snow_Extent_8Day",
    "NASA MODIS Terra 8-day snow extent composite. Combining 8 days removes most cloud gaps, so this is the most complete recent snow map.",
    { legend: legendImg("MODIS_L3_Snow_Extent"), opacity: 0.85, timeLabel: "latest 8 days", color: "#e0f2fe" }),
  nasa("snow-cover-daily", "Snow Cover (VIIRS, daily)", "VIIRS_NOAA20_NDSI_Snow_Cover",
    `NASA VIIRS (NOAA-20) daily snow cover for ${YESTERDAY}. Most recent, but clouds and orbit gaps leave blank areas — compare with the 8-day composite.`,
    { time: YESTERDAY, timeLabel: YESTERDAY, legend: legendImg("MODIS_NDSI_Snow_Cover"), color: "#bae6fd" }),
  nasa("snow-cover-monthly", "Snow Cover (MODIS, monthly %)", "MODIS_Terra_L3_Snow_Cover_Monthly_Average_Pct",
    "NASA MODIS Terra monthly average snow-cover percentage — how often each place was snow-covered during the latest month.",
    { legend: legendImg("MODIS_NDSI_Snow_Cover"), opacity: 0.8, timeLabel: "latest month", color: "#7dd3fc" }),
  gs("basins", "River Basins", "basins", "hydrology", CATEGORY_COLORS.hydrology,
    "Major river basins of South and Central Asia — useful to relate glacier melt to downstream water and flood risk.", { opacity: 0.55 }),
  gs("hkh", "HKH Region", "hkh", "boundaries", "#facc15",
    "Boundary of the Hindu Kush Himalaya (HKH) region, the 'Third Pole' holding the largest ice mass outside the poles.", { opacity: 0.55 }),
  gs("himalaya", "Himalaya", "Himalaya", "boundaries", "#60a5fa", "Extent of the Himalaya mountain range.", { opacity: 0.6 }),
  gs("hindukush", "Hindu Kush", "HinduKush", "boundaries", "#a78bfa", "Extent of the Hindu Kush mountain range.", { opacity: 0.6 }),
  gs("karakoram", "Karakoram", "Karakoram", "boundaries", "#34d399", "Extent of the Karakoram range, home to K2 and many surging glaciers.", { opacity: 0.6 }),
  gs("mountain-ranges", "Mountain Ranges", "MountainRanges", "boundaries", "#f59e0b",
    "Global mountain-range outlines. Helps locate snow and glacier systems in their terrain context.", { opacity: 0.7 }),
  ...yearLayers,
  gs("glaciers", "Glaciers", "glaciers", "glaciers", CATEGORY_COLORS.glaciers,
    "Glacier outlines across the HKH region from the NDMA glacier inventory.", { opacity: 0.85 }),
  {
    id: "extinct-glaciers", name: "Extinct Glaciers", category: "glaciers", provider: "wms",
    source: "GLIMS", url: "https://www.glims.org/geoserver/ows", wmsLayer: "GLIMS:extinct_glaciers_view", version: "1.3.0",
    // GLIMS draws these in black (invisible on dark maps) — restyle bright orange via SLD_BODY.
    wmsStyle: { kind: "polygon+point", fill: "#fb923c", stroke: "#fff7ed", size: 11 },
    style: { legend: [{ label: "Extinct glacier (GLIMS)", color: "#fb923c", shape: "point" }] },
    extent: [-180, -60, 180, 80],
    opacity: 0.95, color: "#fb923c", attribution: "GLIMS Extinct Glaciers", healthBbox: "-20037508.34,-20037508.34,20037508.34,20037508.34",
    description: "Glaciers documented by GLIMS as having disappeared — a direct record of climate-driven ice loss.",
  },
  gs("rivers", "Rivers", "rivers", "hydrology", "#22d3ee", "River network fed by snow and glacier melt.", { opacity: 1 }),
  {
    id: "glof-heat", name: "GLOF Hotspots (heatmap)", category: "hazards", provider: "geojson", source: "NDMA GeoServer",
    wfsLayer: "GLOF", layerType: "heatmap", opacity: 0.85, color: "#f97316",
    description: "Density of the 760 recorded GLOF events — where outburst floods have happened most often. Hotter colours mean more events nearby; fades out as you zoom in.",
    paint: {
      "heatmap-weight": ["interpolate", ["linear"], ["zoom"], 3, 0.6, 9, 1],
      "heatmap-intensity": ["interpolate", ["linear"], ["zoom"], 3, 0.8, 9, 2.5],
      "heatmap-radius": ["interpolate", ["linear"], ["zoom"], 3, 10, 6, 22, 10, 35],
      "heatmap-color": ["interpolate", ["linear"], ["heatmap-density"], 0, "rgba(0,0,0,0)", 0.15, "#1e3a8a", 0.35, "#7c3aed", 0.55, "#ec4899", 0.75, "#f97316", 1, "#fde047"],
    },
    legend: { type: "gradient", stops: ["#1e3a8a", "#7c3aed", "#ec4899", "#f97316", "#fde047"], low: "Few events", high: "Many events" },
  },
  {
    id: "glof-events", name: "GLOF Events (interactive)", category: "hazards", provider: "geojson", source: "NDMA GeoServer",
    wfsLayer: "GLOF", layerType: "circle", opacity: 0.95, color: "#ef4444", interactive: true,
    description: "Every recorded GLOF event as a clickable point — coloured by lake type and sized by how many times the lake has burst. Click a point for glacier, lake, date, cause and impacts.",
    paint: {
      "circle-radius": ["interpolate", ["linear"], ["zoom"], 3, 3.5, 7, 6, 11, 10],
      "circle-color": ["match", ["get", "Lake_type"],
        "Moraine dammed", "#f97316", "Ice dammed", "#22d3ee", "Supraglacial", "#a78bfa", "Water pocket", "#3b82f6",
        "Landslide dammed", "#eab308", "Bedrock", "#94a3b8", "Thermokarst", "#10b981", "#f8fafc"],
      "circle-stroke-color": "#0f172a", "circle-stroke-width": 1.2,
    },
  },
  gs("glof", "GLOF Lakes", "GLOF", "hazards", CATEGORY_COLORS.hazards,
    "Glacial lakes with Glacial Lake Outburst Flood (GLOF) potential. Monitor these for early-warning and evacuation planning.", { opacity: 0.95 }),
];

// Attach multi-colour styles (layerStyles.js) to the NDMA vector layers.
MAP_LAYERS.forEach((l) => { if (LAYER_STYLES[l.id]) l.style = LAYER_STYLES[l.id]; });
MAP_LAYERS.find((l) => l.id === "glof-events").style = { legend: LAKE_TYPE_LEGEND, legendTitle: "Lake type" };

export const LAYER_INDEX = Object.fromEntries(MAP_LAYERS.map((l, i) => [l.id, { ...l, order: i }]));
export const getLayer = (id) => LAYER_INDEX[id];
export const DATA_SOURCES = [...new Set(MAP_LAYERS.map((l) => l.source))];
