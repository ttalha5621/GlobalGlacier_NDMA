import { useSelector } from "react-redux";
import { ListChecks } from "lucide-react";
import { MAP_LAYERS } from "./mapLayers";
import { getLegendGraphicUrl } from "../../services/geoServer";
import { GlassPanel } from "../ui/Glass";

function StyleLegend({ style }) {
  return (
    <div className="mt-2">
      {style.legendTitle && <div className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-faint">{style.legendTitle}</div>}
      <ul className="grid grid-cols-2 gap-x-3 gap-y-1">
        {style.legend.map((it) => (
          <li key={it.label} className={it.gradient ? "col-span-2" : undefined}>
            <span className="flex items-center gap-2 text-xs text-muted">
              {it.gradient ? (
                <span className="h-2.5 w-24 rounded-full" style={{ background: `linear-gradient(90deg, ${it.gradient.join(",")})` }} />
              ) : it.shape === "point" ? (
                <span className="size-2.5 shrink-0 rounded-full ring-1 ring-black/40" style={{ background: it.color }} />
              ) : it.shape === "line" ? (
                <span className="h-1 w-4 shrink-0 rounded-full" style={{ background: it.color }} />
              ) : it.shape === "outline" ? (
                <span className="size-3 shrink-0 rounded-[3px] border-2" style={{ borderColor: it.color }} />
              ) : (
                <span className="size-3 shrink-0 rounded-[3px]" style={{ background: it.color }} />
              )}
              <span className="truncate">{it.label}</span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function LegendGraphic({ def }) {
  if (def.style?.legend) return <StyleLegend style={def.style} />;
  if (def.legend?.type === "gradient") {
    return (
      <div className="mt-1.5">
        <div className="h-2.5 rounded-full" style={{ background: `linear-gradient(90deg, ${def.legend.stops.join(",")})` }} />
        <div className="mt-1 flex justify-between text-[10px] text-faint"><span>{def.legend.low || "Low"}</span><span>{def.legend.high || "High"}</span></div>
      </div>
    );
  }
  const url = def.legend?.type === "image" ? def.legend.url : getLegendGraphicUrl(def);
  if (!url) return null;
  return (
    <img src={url} alt={`${def.name} legend`} loading="lazy" className="mt-1.5 max-h-48 max-w-full rounded-md bg-white/90 p-1"
      onError={(e) => { e.currentTarget.style.display = "none"; }} />
  );
}

export default function MapLegend({ onClose }) {
  const layers = useSelector((s) => s.map.layers);
  const visible = MAP_LAYERS.filter((l) => layers[l.id].visible).reverse();
  return (
    <GlassPanel title="Legend" icon={ListChecks} onClose={onClose}>
      {visible.length === 0 ? (
        <p className="py-6 text-center text-sm text-muted">Switch on a layer to see its legend.</p>
      ) : (
        <ul className="space-y-3">
          {visible.map((def) => (
            <li key={def.id} className="glass-soft rounded-xl p-2.5">
              <div className="flex items-center gap-2 text-sm font-medium">
                <span className="size-3 rounded-[4px]" style={{ background: def.color }} />
                {def.name}
                <span className="ms-auto text-[11px] text-faint">{def.source}{def.timeLabel ? ` · ${def.timeLabel}` : ""}</span>
              </div>
              <LegendGraphic def={def} />
            </li>
          ))}
        </ul>
      )}
    </GlassPanel>
  );
}
