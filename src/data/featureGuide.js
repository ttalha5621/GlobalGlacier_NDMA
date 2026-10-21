/**
 * Single source of truth describing every feature of the portal.
 * Drives the Feature Guide page, the offline assistant, and the Gemini system prompt.
 */
export const FEATURE_GUIDE = [
  {
    id: "dashboard", group: "Getting started", icon: "LayoutDashboard", title: "Dashboard",
    keywords: ["dashboard", "home", "overview", "kpi", "summary", "start"],
    summary: "The command-centre home page. It shows live counts of data layers, active layers, monitoring modules, data sources and alerts over a slowly rotating globe, plus shortcuts into every module.",
    steps: ["Click **Dashboard** in the sidebar.", "Read the KPI cards at the top for the current state of the portal.", "Click any module card's **Open** button to jump to it on the map."],
  },
  {
    id: "modules", group: "Getting started", icon: "Orbit", title: "Monitoring modules",
    keywords: ["module", "hkh", "arctic", "antarctic", "glof", "projection", "snow cover", "extinct", "mountain", "cryosphere"],
    summary: "Each module (HKH, GLOF Hazard Watch, Arctic, Antarctic, Daily Snow Cover, Extinct Glaciers, Mountain Ranges, Flood Projection, Global Cryosphere) flies the map to the right region, sets globe or flat view, and switches on the most relevant layers. Some modules also show explanatory videos.",
    steps: ["Open **Monitoring** in the sidebar and choose a module.", "The map flies to the region and enables the module's layers.", "Use the **Media** panel (bottom-right) to watch the module's videos, if any."],
  },
  {
    id: "layers", group: "Map", icon: "Layers", title: "Layer control",
    keywords: ["layer", "layers", "toggle", "visibility", "opacity", "transparency", "wms", "geoserver", "data"],
    summary: "Switch datasets on and off, change their transparency, and read what each one shows. Layers are grouped by category (Snow & Sea Ice, Glaciers, Hazards, Hydrology, Regions, Snow & Ice Time Series). Layers only download when switched on, which keeps the map fast.",
    steps: ["Click the **Layers** button on the map toolbar (left side of the map).", "Tick a layer to show it; untick to hide it.", "Drag its **opacity slider** to make it more or less transparent.", "Click the **ⓘ** icon for a description, or the ✨ icon to ask the AI guide about it."],
  },
  {
    id: "timeseries", group: "Map", icon: "Clock", title: "Snow & ice time series (2016–2026)",
    keywords: ["time", "series", "year", "years", "2016", "2020", "2026", "change", "retreat", "compare"],
    summary: "Yearly glacier-extent layers for the HKH region. Compare years to see where glaciers are retreating.",
    steps: ["Open **Analytics** and use the **Snow & ice time series** strip and trend chart, or open the **Layers** panel → Snow & Ice Time Series.", "Switch on two years with different colours and lower the opacity of the top one to compare."],
  },
  {
    id: "basemap", group: "Map", icon: "Satellite", title: "Basemaps",
    keywords: ["basemap", "base map", "satellite", "streets", "dark", "light", "style", "background"],
    summary: "Change the background map between Satellite Streets, Satellite, Streets, Dark and Light. Your data layers stay on when you switch.",
    steps: ["Click the **Basemap** button on the map toolbar.", "Pick a style from the thumbnails."],
  },
  {
    id: "legend", group: "Map", icon: "ListChecks", title: "Legend",
    keywords: ["legend", "colour", "color", "key", "symbols", "meaning"],
    summary: "Explains the colours of every visible layer. GeoServer layers show the server's own legend graphic.",
    steps: ["Click the **Legend** button on the map toolbar.", "Only layers that are currently visible are listed."],
  },
  {
    id: "navigation", group: "Map", icon: "Compass", title: "Navigation, globe & rotation",
    keywords: ["zoom", "rotate", "compass", "north", "pan", "globe", "3d", "2d", "projection", "spin", "play", "pause", "fullscreen"],
    summary: "Zoom with + / −, reset north with the compass, switch between a 3D globe and a flat 2D map, pause or resume the auto-rotating globe, and expand the map to full screen.",
    steps: ["Use the zoom and compass buttons at the top-right of the map.", "Click **2D/3D** on the toolbar to change projection.", "Click **Play/Pause** to start or stop globe rotation.", "Click the **fullscreen** button (top-right) to expand the map."],
  },
  {
    id: "location", group: "Map", icon: "LocateFixed", title: "My location & coordinates",
    keywords: ["location", "gps", "where", "coordinates", "lat", "lon", "latitude", "longitude", "cursor"],
    summary: "The status bar shows the latitude/longitude under your cursor. The locate button centres the map on your current position (your browser will ask for permission).",
    steps: ["Move the mouse over the map and read the coordinates in the bottom status bar.", "Click the **locate** button (top-right of map) to find your position."],
  },
  {
    id: "measure", group: "Tools", icon: "Ruler", title: "Measure distance & area",
    keywords: ["measure", "distance", "area", "length", "km", "polygon", "line", "ruler", "size"],
    summary: "Measure straight-line distances along a path, or the area of a shape, directly on the map — for example the length of a valley or the size of a glacial lake.",
    steps: ["Click **Tools** on the map toolbar, then **Distance** or **Area**.", "Click on the map to add points.", "Double-click to finish. The result appears in the Tools panel.", "Click **Clear** to start again, or choose the tool again to exit."],
  },
  {
    id: "inspect", group: "Tools", icon: "ScanSearch", title: "Inspect a location",
    keywords: ["inspect", "identify", "info", "click", "feature", "attribute", "query", "what is here"],
    summary: "Click anywhere to see its coordinates and, where the GeoServer allows it, the attributes of visible GeoServer layers at that point.",
    steps: ["Open **Tools** and choose **Inspect**.", "Click a location on the map. A popup shows coordinates and feature details."],
  },
  {
    id: "search", group: "Tools", icon: "Search", title: "Global search",
    keywords: ["search", "find", "place", "city", "go to", "coordinates", "locate place"],
    summary: "One search box for places (via Mapbox), data layers, monitoring modules, and raw coordinates like `35.9, 74.3`.",
    steps: ["Click the search box at the top (or press **/**).", "Type a place, layer name or coordinates.", "Pick a result to fly there or switch the layer on."],
  },
  {
    id: "terrain", group: "Map", icon: "Mountain", title: "3D terrain",
    keywords: ["3d", "terrain", "elevation", "relief", "tilt", "pitch", "mountains", "dem"],
    summary: "Shows real mountain relief in 3D (Mapbox terrain, 1.6× exaggeration) so valleys, glaciers and lake positions can be read in context. Works with every layer.",
    steps: ["Click the **mountain** button on the map toolbar.", "Right-click-drag (or Ctrl + drag) to tilt and rotate.", "Click the button again to return to the flat map."],
  },
  {
    id: "timelapse", group: "Map", icon: "Clock", title: "Snow & ice time-lapse",
    keywords: ["time-lapse", "timelapse", "animation", "play", "years", "animate", "history"],
    summary: "Plays the 2016–2026 snow & ice rasters year by year on the map, with the measured area for each year and a bar chart you can click.",
    steps: ["Click the **history** (clock) button on the map toolbar.", "Press **Play**; change speed or drag the year slider.", "Click any bar to jump to that year."],
  },
  {
    id: "glof-hotspots", group: "Map", icon: "TriangleAlert", title: "GLOF hotspots & event details",
    keywords: ["heatmap", "hotspot", "density", "events", "click", "popup", "details", "glof history"],
    summary: "A heatmap of the 760 recorded GLOF events shows where outbursts cluster; the interactive events layer lets you click any event to see glacier, lake, date, trigger, volume, discharge and impacts.",
    steps: ["Open **Layers** → Hazards.", "Tick **GLOF Hotspots (heatmap)** and/or **GLOF Events (interactive)**.", "Click a point for its full record."],
  },
  {
    id: "aoi", group: "Tools", icon: "ScanSearch", title: "Area analysis & AI situation brief",
    keywords: ["area analysis", "aoi", "analyse", "analyze", "polygon", "draw", "situation", "brief", "statistics"],
    summary: "Draw any area to get the GLOF events inside it, glaciers and ice area (from GeoServer), snow & ice cover for every year 2016–2026 and the 7-day weather — then let the AI write a situation brief.",
    steps: ["Open **Tools** → **Area** and draw the area (double-click to finish).", "Click **Analyse this area**.", "Click **AI situation brief** for a written report."],
  },
  {
    id: "early-warning", group: "Insights", icon: "Siren", title: "GLOF early warning (weather watch)",
    keywords: ["early warning", "warning", "forecast", "weather", "heat", "rain", "risk", "alert", "bulletin"],
    summary: "Checks the 7-day forecast (MET Norway / Open-Meteo) at Pakistan's most outburst-prone lakes, adjusts temperature to lake height and scores risk with transparent rules (heat, heavy rain, history, season). The AI can turn it into a bulletin.",
    steps: ["Open **GLOF Early Warning** in the sidebar.", "Review High / Moderate lakes and their 7-day strip.", "Click **Map** to fly to a lake, or **AI bulletin** for a written warning."],
  },
  {
    id: "share", group: "Tools", icon: "Search", title: "Share a map view",
    keywords: ["share", "link", "url", "copy", "send", "bookmark"],
    summary: "Copies a link that reopens exactly the same module, position, tilt, layers, basemap and 3D setting.",
    steps: ["Set up the map.", "Click the **share** button on the map toolbar — the link is copied.", "Paste it in an email or chat."],
  },
  {
    id: "snow-trends", group: "Insights", icon: "TrendingDown", title: "Snow Trends & Outlook (MODIS + SMAP)",
    keywords: ["trend", "trends", "modis", "smap", "snow cover", "snow water", "projection", "forecast", "2038", "future", "climate", "chart"],
    summary: "Measures 25+ years of NASA MODIS snow-covered area and 10+ years of SMAP snow water storage for the Upper Indus, Gilgit-Baltistan & KP or the whole HKH, analyses each season separately (annual, winter peak, spring melt, late-summer ice) with its own trend, significance test and lower/central/upper scenarios to 2038, plus which calendar months are changing and the projected 2038 seasonal cycle. The AI turns it into a future analysis.",
    steps: ["Open **Snow Trends & Outlook** in the sidebar.", "Pick a region. The first run downloads the satellite history (about a minute); later visits are instant.", "Hover the charts for values; click **AI future analysis** or **CSV**."],
  },
  {
    id: "zoom-layer", group: "Map", icon: "Layers", title: "Fit map to layer",
    keywords: ["zoom", "fit", "extent", "zoom to layer", "where is", "show layer"],
    summary: "Switching a layer on moves the map so the whole layer is in view (global layers show the world). The ⌖ button next to each layer zooms to it at any time.",
    steps: ["Tick a layer in **Layers** — the map flies to it.", "Or click the **zoom to layer** icon next to any layer."],
  },
  {
    id: "analytics", group: "Insights", icon: "ChartColumn", title: "Analytics",
    keywords: ["analytics", "chart", "statistics", "count", "features", "wfs", "numbers"],
    summary: "Summaries of the data catalogue (layers by category and source), the glacier time-series explorer, and live feature counts from GeoServer (WFS) when the server is reachable.",
    steps: ["Click **Analytics** in the sidebar.", "Click **Fetch counts** to query GeoServer for live feature totals."],
  },
  {
    id: "reports", group: "Insights", icon: "FileText", title: "Reports & map export",
    keywords: ["report", "export", "print", "pdf", "png", "image", "snapshot", "download", "share"],
    summary: "Create a situation snapshot: capture the current map view, list the active layers and sources, add notes, then print / save as PDF or download the map image.",
    steps: ["Set up the map the way you want it.", "Click **Reports** in the sidebar, then **Capture map**.", "Add a title and notes, then click **Print / PDF** or **Download PNG**."],
  },
  {
    id: "alerts", group: "Insights", icon: "Bell", title: "Alerts & notifications",
    keywords: ["alert", "alerts", "notification", "warning", "error", "bell", "offline"],
    summary: "System alerts such as a GeoServer being unreachable or a layer failing to load. The bell icon shows unread alerts; the Alerts page keeps the full log.",
    steps: ["Click the **bell** in the top bar for recent alerts.", "Open **Alerts** in the sidebar for the full log and filters."],
  },
  {
    id: "health", group: "Settings", icon: "Bell", title: "Layer health check",
    keywords: ["health", "check", "status", "working", "broken", "empty", "no data", "layers running"],
    summary: "Tests every data layer with a real map tile and shows whether it loads, contains data, and how fast it answered — useful after network changes or before a briefing.",
    steps: ["Open **Settings**.", "Click **Check all layers** in the Layer health check card.", "Green = running with data, amber = loads but empty in the test area, red = unreachable."],
  },
  {
    id: "translate", group: "Language & AI", icon: "Languages", title: "Translate the portal (Google Translate)",
    keywords: ["translate", "translation", "language", "urdu", "arabic", "chinese", "pashto", "sindhi", "english"],
    summary: "Translate the entire interface — menus, panels, the feature guide and AI answers — into Urdu, Pashto, Sindhi, Punjabi, Arabic, Chinese and more using Google Translate.",
    steps: ["Click the **language** button (🌐) in the top bar.", "Choose a language. The page is translated instantly.", "Choose **English** to return to the original text."],
  },
  {
    id: "assistant", group: "Language & AI", icon: "Sparkles", title: "AI guide (Google Gemini)",
    keywords: ["ai", "assistant", "gemini", "google", "help", "explain", "question", "chat", "guide"],
    summary: "Ask questions in plain language and get explanations of any feature, layer or module, answered in your selected language by Google Gemini. Without an API key, a built-in offline guide answers instead. Answers can be read aloud.",
    steps: ["Click **Ask AI** in the top bar (or the ✨ icon next to any layer or module).", "Type a question or pick a suggested one.", "Click the speaker icon to hear the answer."],
  },
  {
    id: "theme", group: "Settings", icon: "Sun", title: "Theme & preferences",
    keywords: ["theme", "dark", "light", "mode", "settings", "preferences", "units", "default"],
    summary: "Switch between the dark command-centre theme and a light theme, choose the default basemap, measurement units and globe rotation. Preferences are saved in your browser.",
    steps: ["Click the sun/moon icon in the top bar to switch theme.", "Open **Settings** for all preferences."],
  },
];

export const featureGuideAsText = () =>
  FEATURE_GUIDE.map((f) => `### ${f.title}\n${f.summary}\nHow: ${f.steps.join(" ")}`).join("\n\n").replace(/\*\*/g, "");
