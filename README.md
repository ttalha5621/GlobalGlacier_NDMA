# Global Glacier Monitoring Portal · NDMA

A map-first GIS command centre for glacier, snow, sea-ice and GLOF hazard monitoring, rebuilt on React + Vite with a gradient glass interface, a **single Mapbox engine**, GeoServer integration, **Google Translate** for the whole UI and a **Google Gemini AI guide** that explains every feature.

## Quick start

```bash
npm install
npm run dev        # http://localhost:3000
npm run build      # production build → dist/
npm run preview    # serve the build
npm run lint
```

## Environment (`.env`, never committed)

| Variable | Purpose |
| --- | --- |
| `VITE_MAPBOX_ACCESS_TOKEN` | Mapbox public token (basemaps + place search) |
| `VITE_GEOSERVER_URL` | e.g. `http://172.18.1.70:8080/geoserver` |
| `VITE_GEOSERVER_WORKSPACE` | default workspace, `global_snow_cover_dynamics` |
| `VITE_GEOSERVER_PROXY` | `true` (default) loads GeoServer through the app's `/geoserver` proxy so tiles work without CORS; `false` calls GeoServer directly |
| `VITE_API_BASE_URL` | portal backend (shared Axios instance) |
| `VITE_GEMINI_API_KEY` | optional — Google Gemini key for the AI guide ([get one](https://aistudio.google.com/apikey)) |
| `VITE_GEMINI_MODEL` | default `gemini-3.8-flash`; the guide automatically falls back to other Flash models if one is retired, busy or over quota |

Restart `npm run dev` after editing `.env`. Copy `.env.example` for new machines.

> **Gemini key security:** `VITE_*` values are visible in the browser. Restrict the key to your portal's domain (HTTP referrer restriction) in Google Cloud Console, or route requests through a backend proxy for public deployments. Without a key the guide still works offline from `src/data/featureGuide.js`.

## Media files

Videos are too large for Git. Copy the old `src/assets/Video_Data/` folder to **`public/media/Video_Data/`** (same sub-folders: `Arctic/`, `Antarctic/`, `Projections/`, `Video_for_HKH.mp4`, `HKH basin.mp4`). Modules show a friendly placeholder for any missing file.

## Features

- **Dashboard** — animated KPIs, module cards, data-source health, over a rotating globe.
- **9 monitoring modules** — Global Cryosphere, HKH, GLOF Hazard Watch, Arctic, Antarctic, Daily Snow Cover, Extinct Glaciers, Mountain Ranges, Flood Projection. Old URLs (`/hkh`, `/artic`, …) redirect.
- **Map Explorer** — 28 layers (NDMA GeoServer, NASA GIBS incl. MODIS/VIIRS snow cover and SMAP snow mass, GLIMS) with visibility, opacity, info, legend (incl. GeoServer `GetLegendGraphic`), loading/error states.
- **Basemaps** — Dark (default), Satellite Streets, Satellite, Streets, Light (no map re-creation).
- **Layer health check** (Settings) — tests a real tile from every layer.
- **Tools** — measure distance & area, inspect (coordinates + WMS `GetFeatureInfo`), geolocate, fullscreen, 2D/3D, globe rotation, scale, live cursor coordinates.
- **Global search** — places (Mapbox geocoding), layers, modules, raw coordinates. Press `/`.
- **3D terrain** — Mapbox Terrain-DEM with tilt; works with every layer.
- **Snow & ice time-lapse** — plays 2016–2026 on the map with the measured area per year.
- **GLOF hotspots** — heatmap of 760 recorded events + clickable event points with full records.
- **Area analysis** — draw a polygon → GLOF events, glaciers (GeoServer CQL), snow & ice per year, 7-day weather → AI situation brief.
- **GLOF Early Warning** (`/warning`) — 7-day MET Norway forecast (Open-Meteo fallback) at Pakistan's most outburst-prone lakes, lapse-rate corrected to lake height and scored with transparent rules; AI bulletin. Advisory only.
- **Snow Trends & Outlook** (`/trends`) — NASA MODIS monthly snow cover (2000→) and SMAP snow mass (2015→) decoded through NASA colour maps into snow-covered area (km²) and snow water storage (km³) for the Upper Indus, GB & KP, or HKH; each seasonal category (annual, winter peak, spring melt season, late-summer ice; SMAP peak, spring and water-year storage) gets its own Sen's-slope trend, 90% confidence interval, Mann–Kendall test and lower/central/upper damped-trend scenarios to 2038; month-by-month trends and a projected 2038 seasonal cycle. Both datasets load in parallel at native resolution, are cached per region (latest month refreshed daily) and other regions are pre-fetched in the background. CSV export (series + scenarios); AI future analysis.
- **Fit to layer** — switching a layer on fits the map to its extent (GeoServer capabilities); ⌖ button per layer.
- **Share links** — `/map/<module>?v=lng,lat,zoom,bearing,pitch&l=layers&b=basemap&t=1` reopens the exact view.
- **Analytics** — catalogue charts, 2016–2026 glacier time-series toggles, live WFS feature counts.
- **Reports** — capture the map, add notes, print/PDF or download PNG.
- **Alerts** — notification centre + log; GeoServer health check every 2 minutes.
- **Google Translate** — 14 languages incl. Urdu, Pashto, Sindhi, Punjabi, Arabic, Chinese.
- **AI Feature Guide (Gemini)** — answers in the selected language, "Explain" buttons on every layer and module, read-aloud.
- **Dark / light theme**, responsive from 390 px phones to 1920 px screens, keyboard and screen-reader friendly.

## Architecture

```
src/
  config/env.js            all env access (no hardcoded URLs/tokens)
  config/theme.js          colour system
  components/map/
    MapboxMap.jsx          THE single Mapbox instance (mounted once in AppLayout)
    mapConfig.js           basemaps, globe fog, rotation
    mapLayers.js           layer catalogue — add layers here only
    mapScenes.js           monitoring modules (camera, projection, default layers, media)
    mapUtils.js            distance/area/coordinate helpers
    LayerControl, MapLegend, BasemapSwitcher, MeasureTool, MapSearch, MediaPanel, MapControls
  hooks/                   useLayerSync, useAutoRotate, useMapTools
  services/                api.js (Axios), geoServer.js (WMS/WFS/WMTS), mapService.js,
                           googleTranslate.js, googleAI.js (Gemini)
  store/                   Redux Toolkit: map, ui, status slices
  pages/                   Dashboard, MapPage, Analytics, Reports, Alerts, Settings, FeatureGuide
  data/featureGuide.js     feature documentation (feeds Guide page + AI)
```

Pages never create maps: they dispatch `applyScene`, `toggleLayer`, `setBasemap` etc., and `MapboxMap` syncs Mapbox to Redux. Raster sources are added lazily the first time a layer is switched on and re-attached after basemap changes.

### Adding a GeoServer layer

```js
// src/components/map/mapLayers.js
gs("landslides", "Landslides", "landslides", "hazards", "#f97316", "Recorded landslide zones."),
```

## GeoServer, CORS and the proxy

Mapbox GL downloads WMS tiles with `fetch()` to draw them in WebGL, so the browser requires GeoServer to send CORS headers.
A WMS link opened directly in the browser (or GeoServer's OpenLayers preview) works without CORS — which is why a layer can open fine
on its own yet stay on "loading" inside a Mapbox app.

- **Development / `npm run preview`:** `vite.config.js` proxies `/geoserver/*` to `VITE_GEOSERVER_URL`. Nothing to configure.
- **Production:** serve the built `dist/` from a web server that also reverse-proxies `/geoserver` to GeoServer, e.g. nginx:

  ```nginx
  location /geoserver/ { proxy_pass http://172.18.1.70:8080/geoserver/; }
  ```

  Or enable CORS on GeoServer (uncomment the `cross-origin` filter in `webapps/geoserver/WEB-INF/web.xml`, restart) and set `VITE_GEOSERVER_PROXY=false`.

## Notes

- If the portal is served over HTTPS, the GeoServer must be HTTPS too (browsers block mixed content).
- WFS counts, `GetFeatureInfo` and map PNG export need CORS enabled on GeoServer.
- Snow & ice time-series layers are shown as 2016–2026; each loads the GeoServer layer one year earlier (2016 → `2015` … 2026 → `2025`), as in the original portal.
- NDMA layers are coloured by attribute using styles sent with each request (`src/components/map/layerStyles.js`); GeoServer styles are not modified.
