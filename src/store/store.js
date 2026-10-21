import { configureStore } from "@reduxjs/toolkit";
import mapReducer from "./slices/mapSlice";
import uiReducer from "./slices/uiSlice";
import statusReducer from "./slices/statusSlice";
import { saveJSON } from "../utils/storage";
import { currentTranslateLanguage } from "../services/googleTranslate";

export const store = configureStore({
  reducer: { map: mapReducer, ui: uiReducer, status: statusReducer },
});

// Initial language comes from Google's persisted cookie.
store.dispatch({ type: "status/setLanguage", payload: currentTranslateLanguage() });

// Persist user preferences only (never map data).
let last = "";
store.subscribe(() => {
  const { ui, map } = store.getState();
  const prefs = { v: 2, basemap: map.basemap, units: ui.units, rotationEnabled: ui.rotationEnabled };
  const key = JSON.stringify(prefs) + ui.theme;
  if (key === last) return;
  last = key;
  saveJSON("ggp-settings", prefs);
  try { localStorage.setItem("ggp-theme", ui.theme); } catch { /* ignore */ }
  document.documentElement.dataset.theme = ui.theme;
});
