/**
 * Monitoring modules. Each module is a "scene" for the single map:
 * a camera, a projection and a default set of layers, plus optional media.
 * Media lives in /public/media (large files are not committed).
 */
export const SCENES = [
  {
    id: "cryosphere", title: "Global Cryosphere", short: "Cryosphere", icon: "Snowflake", color: "#06b6d4",
    summary: "Snow depth, sea-ice concentration and snow-water equivalent from NASA on a rotating globe.",
    camera: { center: [-70.92, 70.52], zoom: 1.6 }, projection: "globe", autoRotate: true,
    layers: ["sea-ice-concentration"],
    pick: ["sea-ice-concentration", "snow-cover-8day", "smap-snow-mass", "snow-depth-glaciated"],
  },
  {
    id: "hkh", title: "Hindu Kush Himalaya", short: "HKH", icon: "MountainSnow", color: "#3b82f6",
    summary: "Glaciers, basins, rivers, ranges and a 2016–2026 glacier time series for the Third Pole.",
    camera: { center: [78.5, 32.5], zoom: 4.2 }, projection: "mercator",
    layers: ["hkh", "glaciers"], focus: "glaciers",
    media: [
      { title: "HKH overview", src: "/media/Video_Data/Video_for_HKH.mp4" },
      { title: "HKH basins", src: "/media/Video_Data/HKH basin.mp4" },
    ],
  },
  {
    id: "glof", title: "GLOF Hazard Watch", short: "GLOF", icon: "TriangleAlert", color: "#ef4444",
    summary: "Glacial lakes with outburst-flood potential alongside glaciers and the rivers they feed.",
    camera: { center: [74.5, 35.8], zoom: 6 }, projection: "mercator",
    layers: ["glaciers", "rivers", "glof"], focus: "glof",
  },
  {
    id: "arctic", title: "Arctic", short: "Arctic", icon: "Snowflake", color: "#22d3ee",
    summary: "Arctic sea ice and snow cover with annual sea-ice animations.",
    camera: { center: [-40, 78], zoom: 1.9 }, projection: "globe",
    layers: ["sea-ice-concentration"],
    media: [
      { title: "Annual Arctic sea ice", src: "/media/Video_Data/Arctic/Annual_Arctic_Sea_Ice.mp4" },
      { title: "Sea ice", src: "/media/Video_Data/Arctic/Sea_Ice.mp4" },
      { title: "Snow cover & sea ice", src: "/media/Video_Data/Arctic/Snow_Cover_Sea_Ice.mp4" },
    ],
  },
  {
    id: "antarctic", title: "Antarctic", short: "Antarctic", icon: "Globe", color: "#8b5cf6",
    summary: "Southern Ocean sea ice and Antarctic ice-sheet context with animations.",
    camera: { center: [20, -78], zoom: 1.9 }, projection: "globe",
    layers: ["sea-ice-concentration"],
    media: [
      { title: "Antarctic view 1", src: "/media/Video_Data/Antarctic/1.mp4" },
      { title: "Antarctic view 2", src: "/media/Video_Data/Antarctic/2.mp4" },
      { title: "Antarctic view 3", src: "/media/Video_Data/Antarctic/3.mp4" },
    ],
  },
  {
    id: "snow-cover", title: "Daily Snow Cover", short: "Snow Cover", icon: "CloudSnow", color: "#e0f2fe",
    summary: "Current snow cover from NASA: 8-day composite, yesterday's daily pass, monthly %, and snow mass.",
    camera: { center: [72, 34], zoom: 3.6 }, projection: "mercator",
    layers: ["snow-cover-8day"], focus: "snow-cover-8day",
    pick: ["snow-cover-8day", "snow-cover-daily", "snow-cover-monthly", "smap-snow-mass"],
  },
  {
    id: "extinct-glaciers", title: "Extinct Glaciers", short: "Extinct", icon: "Thermometer", color: "#f97316",
    summary: "Glaciers that have disappeared, as documented by GLIMS.",
    camera: { center: [69.35, 30.38], zoom: 2.5 }, projection: "globe", autoRotate: true,
    layers: ["extinct-glaciers"],
  },
  {
    id: "mountain-ranges", title: "Mountain Ranges", short: "Ranges", icon: "Mountain", color: "#f59e0b",
    summary: "Mountain-range outlines with the Himalaya, Hindu Kush and Karakoram.",
    camera: { center: [69.35, 30.38], zoom: 2.5 }, projection: "mercator",
    layers: ["mountain-ranges"],
  },
  {
    id: "projection", title: "Flood Projection", short: "Projection", icon: "Waves", color: "#10b981",
    summary: "Flood-intrusion projection animation with basins and rivers for context.",
    camera: { center: [70, 29.5], zoom: 4.6 }, projection: "mercator",
    layers: ["basins", "rivers"], focus: "basins",
    media: [
      { title: "Flood intrusion projection", src: "/media/Video_Data/Projections/Flood_Int.mp4" },
      { title: "Projection timeline", src: "/media/Video_Data/Projections/side_video.gif", type: "image" },
    ],
  },
];

export const EXPLORER_SCENE = {
  id: "explorer", title: "Map Explorer", short: "Explorer", icon: "Layers", color: "#3b82f6",
  summary: "Every layer in one place. Combine datasets, measure, inspect and export.",
  camera: { center: [69.35, 30.38], zoom: 3.4 }, projection: "mercator", layers: null,
};

export const DASHBOARD_SCENE = {
  id: "dashboard", camera: { center: [72, 28], zoom: 1.7 }, projection: "globe", autoRotate: true, layers: null,
};

export const getScene = (id) =>
  id === "explorer" ? EXPLORER_SCENE : id === "dashboard" ? DASHBOARD_SCENE : SCENES.find((s) => s.id === id);
