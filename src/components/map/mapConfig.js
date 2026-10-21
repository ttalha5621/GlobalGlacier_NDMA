/** Static configuration for the single Mapbox engine. */
export const BASEMAPS = [
  { id: "satellite-streets", label: "Satellite Streets", url: "mapbox://styles/mapbox/satellite-streets-v12", swatch: "linear-gradient(135deg,#1f3b2b,#3a5a40 45%,#c9b28a)" },
  { id: "satellite", label: "Satellite", url: "mapbox://styles/mapbox/satellite-v9", swatch: "linear-gradient(135deg,#0f2a1d,#2d4a32 50%,#6b5d3e)" },
  { id: "streets", label: "Streets", url: "mapbox://styles/mapbox/streets-v12", swatch: "linear-gradient(135deg,#f2efe9,#cfe3c5 50%,#a6c8f0)" },
  { id: "dark", label: "Dark", url: "mapbox://styles/mapbox/dark-v11", swatch: "linear-gradient(135deg,#0e1116,#1f242d 55%,#39404c)" },
  { id: "light", label: "Light", url: "mapbox://styles/mapbox/light-v11", swatch: "linear-gradient(135deg,#fafafa,#e7e9ec 55%,#cfd5dc)" },
];

export const DEFAULT_BASEMAP = "dark";

export const DEFAULT_VIEW = { center: [69.3451, 30.3753], zoom: 2.5, bearing: 0, pitch: 0 };

/** Globe atmosphere tuned to the portal's gradient palette. */
export const GLOBE_FOG = {
  range: [0.8, 8],
  color: "rgba(186, 210, 255, 0.55)",
  "high-color": "#1d4ed8",
  "horizon-blend": 0.06,
  "space-color": "#040814",
  "star-intensity": 0.35,
};

export const ROTATION = { secondsPerRevolution: 140, maxSpinZoom: 5, slowSpinZoom: 2 };

export const MEASURE_COLOR = "#06b6d4";

export const getBasemap = (id) => BASEMAPS.find((b) => b.id === id) || BASEMAPS[0];
