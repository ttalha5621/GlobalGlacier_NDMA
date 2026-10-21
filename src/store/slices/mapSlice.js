import { createSelector, createSlice } from "@reduxjs/toolkit";
import { MAP_LAYERS } from "../../components/map/mapLayers";
import { DEFAULT_BASEMAP, DEFAULT_VIEW } from "../../components/map/mapConfig";
import { loadJSON } from "../../utils/storage";

const prefs = loadJSON("ggp-settings", { basemap: DEFAULT_BASEMAP });
// v2: the portal's default basemap became Dark — apply it once to existing browsers too.
if ((prefs.v || 1) < 2) prefs.basemap = DEFAULT_BASEMAP;

const initialLayers = Object.fromEntries(MAP_LAYERS.map((l) => [l.id, { visible: false, opacity: l.opacity }]));

const mapSlice = createSlice({
  name: "map",
  initialState: {
    status: "loading", // loading | ready | error
    basemap: prefs.basemap,
    projection: "globe",
    autoRotate: true,
    sceneId: "dashboard",
    sceneNonce: 0,
    lastMapScene: null, // last module opened on the map page (layers are kept when returning to it)
    layers: initialLayers,
    layerStatus: {}, // id -> loading | loaded | error
    terrain: false, // 3D terrain (Mapbox DEM)
    cameraOverride: null, // camera from a shared link, used instead of the scene camera once
    activeTool: null, // distance | area | inspect
    measure: null, // { mode, value, points }
    view: DEFAULT_VIEW,
    selectedFeature: null,
  },
  reducers: {
    setMapStatus: (s, a) => { s.status = a.payload; },
    setBasemap: (s, a) => { s.basemap = a.payload; },
    setProjection: (s, a) => { s.projection = a.payload; },
    toggleProjection: (s) => { s.projection = s.projection === "globe" ? "mercator" : "globe"; },
    setAutoRotate: (s, a) => { s.autoRotate = a.payload; },
    toggleLayer: (s, a) => { const l = s.layers[a.payload]; if (l) l.visible = !l.visible; },
    setLayerVisible: (s, a) => { const l = s.layers[a.payload.id]; if (l) l.visible = a.payload.visible; },
    setLayerOpacity: (s, a) => { const l = s.layers[a.payload.id]; if (l) l.opacity = a.payload.opacity; },
    hideAllLayers: (s) => { Object.values(s.layers).forEach((l) => { l.visible = false; }); },
    setLayerStatus: (s, a) => { s.layerStatus[a.payload.id] = a.payload.status; },
    /** Apply a module: camera + projection + its default layers. */
    applyScene: (s, a) => {
      const { id, layers, projection, autoRotate, camera, exactLayers } = a.payload;
      s.cameraOverride = camera || null;
      const returning = id === s.lastMapScene;
      s.sceneId = id;
      s.sceneNonce += 1;
      if (id !== "dashboard") s.lastMapScene = id;
      if (projection) s.projection = projection;
      if (typeof autoRotate === "boolean") s.autoRotate = autoRotate;
      if (Array.isArray(layers) && (!returning || exactLayers)) {
        Object.entries(s.layers).forEach(([lid, l]) => { l.visible = layers.includes(lid); });
      }
    },
    /** Time-lapse: show exactly one year of the snow & ice series. */
    showOnlyYear: (s, a) => {
      Object.entries(s.layers).forEach(([id, l]) => { if (id.startsWith("glacier-")) l.visible = id === `glacier-${a.payload}`; });
    },
    toggleTerrain: (s) => { s.terrain = !s.terrain; },
    setTerrain: (s, a) => { s.terrain = a.payload; },
    setActiveTool: (s, a) => { s.activeTool = s.activeTool === a.payload ? null : a.payload; s.measure = null; },
    setMeasure: (s, a) => { s.measure = a.payload; },
    setView: (s, a) => { s.view = a.payload; },
    setSelectedFeature: (s, a) => { s.selectedFeature = a.payload; },
  },
});

export const {
  setMapStatus, setBasemap, setProjection, toggleProjection, setAutoRotate, toggleLayer, setLayerVisible,
  setLayerOpacity, hideAllLayers, setLayerStatus, applyScene, toggleTerrain, setTerrain, showOnlyYear, setActiveTool, setMeasure, setView, setSelectedFeature,
} = mapSlice.actions;

/** Memoised: returns the same array reference until layer visibility actually changes. */
export const selectVisibleLayerIds = createSelector(
  [(st) => st.map.layers],
  (layers) => Object.keys(layers).filter((id) => layers[id].visible),
);

export default mapSlice.reducer;
