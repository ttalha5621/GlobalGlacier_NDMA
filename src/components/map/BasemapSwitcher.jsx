import { useDispatch, useSelector } from "react-redux";
import { Satellite, Check } from "lucide-react";
import { BASEMAPS } from "./mapConfig";
import { setBasemap } from "../../store/slices/mapSlice";
import { GlassPanel } from "../ui/Glass";
import { cx } from "../../utils/cx";

export default function BasemapSwitcher({ onClose }) {
  const dispatch = useDispatch();
  const current = useSelector((s) => s.map.basemap);
  return (
    <GlassPanel title="Basemap" icon={Satellite} onClose={onClose}>
      <div className="grid grid-cols-2 gap-2.5" role="radiogroup" aria-label="Basemap style">
        {BASEMAPS.map((b) => (
          <button key={b.id} type="button" role="radio" aria-checked={current === b.id} onClick={() => dispatch(setBasemap(b.id))}
            className={cx("group rounded-xl p-1.5 text-start transition", current === b.id ? "ring-2 ring-cyan-400" : "glass-soft hover-glass")}>
            <span className="relative block h-16 rounded-lg" style={{ background: b.swatch }}>
              {current === b.id && <span className="absolute end-1.5 top-1.5 grid size-5 place-items-center rounded-full bg-cyan-500 text-white"><Check size={12} /></span>}
            </span>
            <span className="mt-1.5 block px-1 text-xs font-medium">{b.label}</span>
          </button>
        ))}
      </div>
      <p className="mt-3 text-xs text-muted">Your data layers stay switched on when the basemap changes.</p>
    </GlassPanel>
  );
}
