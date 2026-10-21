/**
 * Central runtime configuration. Every service reads from here —
 * no URL, token or key is hardcoded anywhere else in the app.
 */
const trimSlash = (v) => (v || "").replace(/\/+$/, "");

/**
 * GeoServer is reached through the app's own origin (/geoserver → Vite proxy in dev/preview,
 * or your web server's reverse proxy in production) so Mapbox can load tiles without CORS.
 * Set VITE_GEOSERVER_PROXY=false to call GeoServer directly (only if CORS is enabled on it).
 */
function resolveGeoServer() {
  const raw = trimSlash(import.meta.env.VITE_GEOSERVER_URL);
  const useProxy = import.meta.env.VITE_GEOSERVER_PROXY !== "false";
  if (!raw || !useProxy || !/^https?:\/\//.test(raw) || typeof window === "undefined") return raw;
  return `${window.location.origin}${new URL(raw).pathname.replace(/\/+$/, "")}`;
}

export const ENV = {
  MAPBOX_ACCESS_TOKEN: import.meta.env.VITE_MAPBOX_ACCESS_TOKEN || "",
  GEOSERVER_URL: resolveGeoServer(),
  GEOSERVER_DIRECT_URL: trimSlash(import.meta.env.VITE_GEOSERVER_URL),
  GEOSERVER_WORKSPACE: import.meta.env.VITE_GEOSERVER_WORKSPACE || "global_snow_cover_dynamics",
  API_BASE_URL: trimSlash(import.meta.env.VITE_API_BASE_URL),
  GEMINI_API_KEY: import.meta.env.VITE_GEMINI_API_KEY || "",
  GEMINI_MODEL: import.meta.env.VITE_GEMINI_MODEL || "gemini-3.8-flash",
};

export const HAS_MAPBOX_TOKEN = Boolean(ENV.MAPBOX_ACCESS_TOKEN);
export const HAS_GEOSERVER = Boolean(ENV.GEOSERVER_URL);
export const HAS_GEMINI = Boolean(ENV.GEMINI_API_KEY);
