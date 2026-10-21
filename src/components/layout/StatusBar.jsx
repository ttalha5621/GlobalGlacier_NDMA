import { useSelector } from "react-redux";
import { Layers, Server, Map as MapIcon, Clock, ZoomIn } from "lucide-react";
import { StatusDot } from "../ui/Glass";
import CoordinateDisplay from "../map/CoordinateDisplay";
import { STATUS_COLORS } from "../../config/theme";
import { getBasemap } from "../map/mapConfig";
import { selectVisibleLayerIds } from "../../store/slices/mapSlice";

const mapColor = { ready: STATUS_COLORS.online, loading: STATUS_COLORS.checking, error: STATUS_COLORS.offline };

export default function StatusBar() {
  const mapStatus = useSelector((s) => s.map.status);
  const gs = useSelector((s) => s.status.geoserver);
  const lastChecked = useSelector((s) => s.status.lastChecked);
  const active = useSelector(selectVisibleLayerIds).length;
  const basemap = useSelector((s) => s.map.basemap);
  const zoom = useSelector((s) => s.map.view.zoom);
  const sep = <span className="hidden h-3 w-px bg-[var(--border-strong)] sm:block" />;
  return (
    <footer className="glass relative z-20 flex h-8 shrink-0 items-center gap-3 overflow-hidden rounded-none border-x-0 border-b-0 px-3 text-[11px] text-muted sm:gap-4 sm:px-4" aria-label="System status">
      <span className="flex items-center gap-1.5" role="status">
        <StatusDot color={mapColor[mapStatus]} /> Map {mapStatus === "ready" ? "online" : mapStatus === "error" ? "unavailable" : "loading"}
      </span>
      {sep}
      <span className="flex items-center gap-1.5"><Server size={12} /> GeoServer <StatusDot color={STATUS_COLORS[gs] || STATUS_COLORS.unknown} /> <span className="hidden sm:inline">{gs}</span></span>
      {sep}
      <span className="flex items-center gap-1.5"><Layers size={12} /> {active} active</span>
      <span className="hidden items-center gap-1.5 md:flex">{sep}<MapIcon size={12} /> {getBasemap(basemap).label}</span>
      <span className="hidden items-center gap-1.5 md:flex">{sep}<ZoomIn size={12} /> <span className="notranslate">z{zoom.toFixed(1)}</span></span>
      {lastChecked && (
        <span className="hidden items-center gap-1.5 xl:flex">{sep}<Clock size={12} /> Checked {new Date(lastChecked).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</span>
      )}
      <span className="ms-auto hidden sm:flex"><CoordinateDisplay /></span>
    </footer>
  );
}
