import {
  Bell, ChartColumn, Circle, Clock, CloudSnow, Compass, FileText, Globe, Languages, Layers, LayoutDashboard,
  ListChecks, LocateFixed, Mountain, MountainSnow, Orbit, Ruler, Satellite, ScanSearch, Search, Snowflake,
  Settings, Siren, Sparkles, Sun, Thermometer, TrendingDown, TriangleAlert, Waves,
} from "lucide-react";

const ICONS = {
  Bell, ChartColumn, Circle, Clock, CloudSnow, Compass, FileText, Globe, Languages, Layers, LayoutDashboard,
  ListChecks, LocateFixed, Mountain, MountainSnow, Orbit, Ruler, Satellite, ScanSearch, Search, Snowflake,
  Settings, Siren, Sparkles, Sun, Thermometer, TrendingDown, TriangleAlert, Waves,
};

/** Resolve an icon by name for data-driven config (scenes, feature guide). Tree-shake friendly. */
export default function Icon({ name, ...props }) {
  const Cmp = ICONS[name] || Circle;
  return <Cmp {...props} />;
}
