import { memo, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Layers, Info, Sparkles, Search, EyeOff, LoaderCircle, TriangleAlert, ChevronDown, TrendingUp, Scan } from "lucide-react";
import { layerExtent } from "../../services/geoServer";
import { fitLayerExtent } from "../../services/mapService";
import { motion, AnimatePresence } from "framer-motion";
import { MAP_LAYERS, LAYER_CATEGORIES } from "./mapLayers";
import { toggleLayer, setLayerOpacity, hideAllLayers } from "../../store/slices/mapSlice";
import { openAssistant } from "../../store/slices/uiSlice";
import { GlassPanel, IconButton, GlassBadge } from "../ui/Glass";
import { cx } from "../../utils/cx";

/** Multi-colour layers get a gradient swatch built from their legend colours. */
const swatch = (def) => {
  const cols = def.style?.legend?.flatMap((l) => l.gradient || [l.color]).filter(Boolean) || [];
  return cols.length > 1 ? `linear-gradient(135deg, ${cols.slice(0, 6).join(",")})` : def.color;
};

const LayerRow = memo(function LayerRow({ def }) {
  const dispatch = useDispatch();
  const state = useSelector((s) => s.map.layers[def.id]);
  const status = useSelector((s) => s.map.layerStatus[def.id]);
  const [info, setInfo] = useState(false);
  const pct = Math.round(state.opacity * 100);
  return (
    <li className={cx("rounded-xl p-2 transition", state.visible ? "bg-[var(--glass-hover)]" : "hover-glass")}>
      <div className="flex items-center gap-2.5">
        <input
          id={`lyr-${def.id}`}
          type="checkbox"
          checked={state.visible}
          onChange={() => {
            const turningOn = !state.visible;
            dispatch(toggleLayer(def.id));
            if (turningOn) layerExtent(def).then(fitLayerExtent); // bring the layer's area into view
          }}
          className="size-4 shrink-0 cursor-pointer accent-cyan-500"
        />
        <span className="size-3 shrink-0 rounded-[4px] ring-1 ring-white/20" style={{ background: swatch(def) }} aria-hidden="true" />
        <label htmlFor={`lyr-${def.id}`} className="min-w-0 flex-1 cursor-pointer truncate text-sm">{def.name}</label>
        {state.visible && (status === "loading" || status === "retry") && <LoaderCircle size={14} className="animate-spin text-cyan-400" aria-label="Loading" />}
        {status === "error" && <TriangleAlert size={14} className="text-red-400" aria-label="Failed to load" />}
        <IconButton icon={Scan} label="Zoom to layer" size="sm" tooltipSide="left" onClick={() => layerExtent(def).then(fitLayerExtent)} />
        <IconButton icon={Info} label={`About ${def.name}`} size="sm" active={info} onClick={() => setInfo((v) => !v)} tooltipSide="left" />
        <IconButton icon={Sparkles} label="Ask AI about this layer" size="sm" tooltipSide="left"
          onClick={() => dispatch(openAssistant({ layerId: def.id, prompt: `Explain the "${def.name}" layer in detail: what it shows, the key numbers in the data, where the data comes from, and how NDMA can use it.` }))} />
        <IconButton icon={TrendingUp} label="Future outlook (AI)" size="sm" tooltipSide="left"
          onClick={() => dispatch(openAssistant({ layerId: def.id, prompt: `What is the future outlook for "${def.name}"? Give the current state, observed trend and predictions for 2030, 2050 and 2100, and what it means for Pakistan.` }))} />
      </div>
      {state.visible && (
        <div className="mt-2 flex items-center gap-3 ps-7">
          <input
            type="range" min="0" max="100" value={pct} aria-label={`${def.name} opacity`}
            className="slider w-full" style={{ "--val": `${pct}%` }}
            onChange={(e) => dispatch(setLayerOpacity({ id: def.id, opacity: Number(e.target.value) / 100 }))}
          />
          <span className="w-9 text-end text-xs tabular-nums text-muted">{pct}%</span>
        </div>
      )}
      <AnimatePresence initial={false}>
        {info && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
            <p className="mt-2 ps-7 text-xs leading-relaxed text-muted">{def.description}</p>
            <div className="mt-1.5 flex flex-wrap gap-1.5 ps-7">
              <GlassBadge tone="blue">{def.source}</GlassBadge>
              <GlassBadge tone="slate"><span className="notranslate">{def.provider === "geoserver" ? `WMS · ${def.layer}` : `WMS · ${def.wmsLayer}`}</span></GlassBadge>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </li>
  );
});

function Category({ id, defs, defaultOpen }) {
  const [open, setOpen] = useState(defaultOpen);
  const cat = LAYER_CATEGORIES[id];
  const visible = useSelector((s) => defs.filter((d) => s.map.layers[d.id].visible).length);
  return (
    <div className="mb-2">
      <button type="button" onClick={() => setOpen((v) => !v)} aria-expanded={open}
        className="flex w-full items-center gap-2 rounded-lg px-1 py-1.5 text-xs font-semibold uppercase tracking-wider text-muted hover:text-[var(--text)]">
        <span className="size-2 rounded-full" style={{ background: cat.color }} />
        {cat.label}
        {visible > 0 && <GlassBadge tone="cyan" className="normal-case tracking-normal">{visible} on</GlassBadge>}
        <ChevronDown size={14} className={cx("ms-auto transition", open && "rotate-180")} />
      </button>
      {open && <ul className="space-y-1">{defs.map((d) => <LayerRow key={d.id} def={d} />)}</ul>}
    </div>
  );
}

export default function LayerControl({ onClose }) {
  const dispatch = useDispatch();
  const [q, setQ] = useState("");
  const geoserver = useSelector((s) => s.status.geoserver);
  const groups = useMemo(() => {
    const term = q.trim().toLowerCase();
    const list = term ? MAP_LAYERS.filter((l) => `${l.name} ${l.source} ${l.description}`.toLowerCase().includes(term)) : MAP_LAYERS;
    return Object.keys(LAYER_CATEGORIES).map((c) => [c, list.filter((l) => l.category === c)]).filter(([, d]) => d.length);
  }, [q]);
  return (
    <GlassPanel
      title="Layers" icon={Layers} onClose={onClose} className="max-h-full"
      actions={<IconButton icon={EyeOff} label="Hide all layers" size="sm" onClick={() => dispatch(hideAllLayers())} />}
    >
      <label className="glass-soft mb-3 flex items-center gap-2 rounded-xl px-3">
        <Search size={15} className="text-faint" />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Filter layers" aria-label="Filter layers"
          className="h-9 w-full bg-transparent text-sm outline-none placeholder:text-[var(--text-faint)]" />
      </label>
      {geoserver === "offline" && (
        <div role="status" className="mb-3 flex gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 p-2.5 text-xs text-amber-300 light:text-amber-800">
          <TriangleAlert size={15} className="mt-0.5 shrink-0" />
          <span>The NDMA GeoServer can't be reached from this browser, so Glaciers, Basins, Rivers, GLOF and the time-series layers won't draw. Connect to the NDMA network or VPN — they reload automatically when it's back.</span>
        </div>
      )}
      {groups.length === 0 && <p className="py-6 text-center text-sm text-muted">No layers match “{q}”.</p>}
      {groups.map(([c, defs]) => <Category key={c} id={c} defs={defs} defaultOpen={Boolean(q) || c !== "timeseries"} />)}
    </GlassPanel>
  );
}
