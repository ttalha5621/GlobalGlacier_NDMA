import { SCENES } from "../map/mapScenes";

export const NAV_SECTIONS = [
  {
    label: "Overview",
    items: [
      { to: "/", label: "Dashboard", icon: "LayoutDashboard", end: true },
      { to: "/guide", label: "Feature Guide", icon: "Sparkles" },
    ],
  },
  {
    label: "Map",
    items: [
      { to: "/map/explorer", label: "Map Explorer", icon: "Layers" },
      { panel: "layers", label: "Layers", icon: "Layers", sub: true },
      { panel: "basemap", label: "Basemap", icon: "Satellite", sub: true },
      { panel: "legend", label: "Legend", icon: "ListChecks", sub: true },
      { panel: "tools", label: "Map Tools", icon: "Ruler", sub: true },
    ],
  },
  {
    label: "Monitoring",
    items: SCENES.map((s) => ({ to: `/map/${s.id}`, label: s.title, icon: s.icon, color: s.color })),
  },
  {
    label: "Insights",
    items: [
      { to: "/warning", label: "GLOF Early Warning", icon: "Siren", color: "#f97316" },
      { to: "/trends", label: "Snow Trends & Outlook", icon: "TrendingDown", color: "#22d3ee" },
      { to: "/analytics", label: "Analytics", icon: "ChartColumn" },
      { to: "/reports", label: "Reports", icon: "FileText" },
      { to: "/alerts", label: "Alerts", icon: "Bell", badge: "alerts" },
    ],
  },
  {
    label: "System",
    items: [{ to: "/settings", label: "Settings", icon: "Settings" }],
  },
];
