import { useDispatch, useSelector } from "react-redux";
import { Ruler, Spline, Pentagon, ScanSearch, Eraser } from "lucide-react";
import { setActiveTool, setMeasure } from "../../store/slices/mapSlice";
import { GlassPanel, GlassButton } from "../ui/Glass";
import { cx } from "../../utils/cx";
import { formatArea, formatDistance } from "./mapUtils";
import AoiResults from "./AoiResults";

const TOOLS = [
  { id: "distance", label: "Distance", icon: Spline, hint: "Click to add points, double-click to finish." },
  { id: "area", label: "Area", icon: Pentagon, hint: "Click at least three points, double-click to close the shape — then analyse it." },
  { id: "inspect", label: "Inspect", icon: ScanSearch, hint: "Click the map to see coordinates and layer details." },
];

export default function MeasureTool({ onClose }) {
  const dispatch = useDispatch();
  const tool = useSelector((s) => s.map.activeTool);
  const measure = useSelector((s) => s.map.measure);
  const units = useSelector((s) => s.ui.units);
  const active = TOOLS.find((t) => t.id === tool);
  return (
    <GlassPanel title="Map tools" icon={Ruler} onClose={onClose}>
      <div className="grid grid-cols-3 gap-2">
        {TOOLS.map((t) => (
          <button key={t.id} type="button" aria-pressed={tool === t.id} onClick={() => dispatch(setActiveTool(t.id))}
            className={cx("flex flex-col items-center gap-1.5 rounded-xl p-3 text-xs font-medium transition", tool === t.id ? "bg-brand-grad text-white shadow-lg shadow-cyan-500/20" : "glass-soft hover-glass")}>
            <t.icon size={18} />
            {t.label}
          </button>
        ))}
      </div>
      <p className="mt-3 text-xs text-muted" aria-live="polite">{active ? active.hint : "Choose a tool. Choose it again to switch it off."}</p>
      {measure && (tool === "distance" || tool === "area") && (
        <div className="gradient-border mt-3 rounded-xl p-3" aria-live="polite">
          <div className="text-[11px] uppercase tracking-wider text-muted">{tool === "distance" ? "Total distance" : "Enclosed area"}</div>
          <div className="notranslate font-display text-2xl font-semibold text-grad">
            {tool === "distance" ? formatDistance(measure.value, units) : formatArea(measure.value, units)}
          </div>
          <div className="text-xs text-faint">{measure.points} point{measure.points === 1 ? "" : "s"}{measure.done ? " · finished" : ""}</div>
        </div>
      )}
      {tool === "area" && measure?.done && measure.points >= 3 && <AoiResults key={JSON.stringify(measure.coords)} coords={measure.coords} />}
      {(tool === "distance" || tool === "area") && (
        <GlassButton icon={Eraser} className="mt-3 w-full" onClick={() => dispatch(setMeasure(null))}>Clear measurement</GlassButton>
      )}
    </GlassPanel>
  );
}
