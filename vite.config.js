import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

/**
 * GeoServer proxy: Mapbox GL downloads WMS tiles with fetch() to draw them in WebGL, which the
 * browser only allows when GeoServer sends CORS headers. Routing /geoserver through this server
 * makes the tiles same-origin, so NDMA layers load without changing GeoServer.
 */
function geoserverProxy(env) {
  const url = env.VITE_GEOSERVER_URL;
  if (!url || !/^https?:\/\//.test(url)) return undefined;
  const { origin, pathname } = new URL(url);
  return { [pathname.replace(/\/+$/, "")]: { target: origin, changeOrigin: true, secure: false } };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  const proxy = geoserverProxy(env);
  return {
    plugins: [react(), tailwindcss()],
    server: { port: 3000, open: true, proxy, host: true },
    preview: { port: 4173, proxy },
    build: {
      chunkSizeWarningLimit: 2000,
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (id.includes("mapbox-gl")) return "mapbox";
            if (id.includes("node_modules")) return "vendor";
          },
        },
      },
    },
  };
});
