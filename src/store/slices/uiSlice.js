import { createSlice, nanoid } from "@reduxjs/toolkit";
import { loadJSON } from "../../utils/storage";

const prefs = loadJSON("ggp-settings", { units: "metric", rotationEnabled: true });
let theme = "dark";
try { theme = localStorage.getItem("ggp-theme") || "dark"; } catch { /* ignore */ }

const uiSlice = createSlice({
  name: "ui",
  initialState: {
    theme,
    units: prefs.units,
    rotationEnabled: prefs.rotationEnabled,
    sidebarCollapsed: false,
    mobileNavOpen: false,
    mapPanel: null, // layers | basemap | legend | tools | media
    toasts: [],
    alerts: [], // persistent log for the Alerts page
    unreadAlerts: 0,
    assistant: { open: false, prompt: null },
  },
  reducers: {
    toggleTheme: (s) => { s.theme = s.theme === "dark" ? "light" : "dark"; },
    setTheme: (s, a) => { s.theme = a.payload; },
    setUnits: (s, a) => { s.units = a.payload; },
    setRotationEnabled: (s, a) => { s.rotationEnabled = a.payload; },
    toggleSidebar: (s) => { s.sidebarCollapsed = !s.sidebarCollapsed; },
    setMobileNav: (s, a) => { s.mobileNavOpen = a.payload; },
    setMapPanel: (s, a) => { s.mapPanel = s.mapPanel === a.payload ? null : a.payload; },
    closeMapPanel: (s) => { s.mapPanel = null; },
    notify: {
      reducer: (s, a) => {
        const n = a.payload;
        if (s.toasts.some((t) => t.message === n.message)) return; // de-duplicate
        s.toasts.push(n);
        if (s.toasts.length > 4) s.toasts.shift();
        if (n.type !== "success" && n.log !== false) {
          s.alerts.unshift(n);
          s.alerts = s.alerts.slice(0, 200);
          s.unreadAlerts += 1;
        }
      },
      prepare: ({ type = "info", title, message, log }) => ({ payload: { id: nanoid(), type, title, message, log, time: Date.now() } }),
    },
    dismissToast: (s, a) => { s.toasts = s.toasts.filter((t) => t.id !== a.payload); },
    markAlertsRead: (s) => { s.unreadAlerts = 0; },
    clearAlerts: (s) => { s.alerts = []; s.unreadAlerts = 0; },
    /** payload: string prompt, or { prompt, layerId } to attach live layer analysis. */
    openAssistant: (s, a) => {
      const p = a?.payload;
      s.assistant = { open: true, prompt: typeof p === "string" ? { prompt: p } : p || null };
    },
    closeAssistant: (s) => { s.assistant.open = false; },
    consumeAssistantPrompt: (s) => { s.assistant.prompt = null; },
  },
});

export const {
  toggleTheme, setTheme, setUnits, setRotationEnabled, toggleSidebar, setMobileNav, setMapPanel, closeMapPanel, notify, dismissToast,
  markAlertsRead, clearAlerts, openAssistant, closeAssistant, consumeAssistantPrompt,
} = uiSlice.actions;
export default uiSlice.reducer;
