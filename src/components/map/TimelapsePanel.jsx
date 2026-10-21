import { useEffect, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { History, Play, Pause, SkipBack, SkipForward, Gauge } from "lucide-react";
import { GlassPanel, GlassTabs, IconButton } from "../ui/Glass";
import { TIMESERIES_YEARS, getLayer } from "./mapLayers";
import { showOnlyYear } from "../../store/slices/mapSlice";
import { snowIceSeries } from "../../services/layerInsights";
import { flyTo } from "../../services/mapService";

const SPEEDS = { slow: 2600, normal: 1600, fast: 900 };

/** Animates the 2016–2026 snow & ice rasters on the single map, with the measured area per year. */
export default function TimelapsePanel({ onClose }) {
  const dispatch = useDispatch();
  const layers = useSelector((s) => s.map.layers);
  const current = TIMESERIES_YEARS.find((y) => layers[`glacier-${y}`]?.visible) ?? null;
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState("normal");
  const [series, setSeries] = useState(null);
  const idx = useRef(Math.max(0, TIMESERIES_YEARS.indexOf(current)));

  // Start on the first year and frame the HKH when the panel opens.
  useEffect(() => {
    if (current === null) dispatch(showOnlyYear(TIMESERIES_YEARS[0]));
    flyTo({ center: [80, 32.5], zoom: 4 });
    snowIceSeries().then(setSeries).catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps -- run once on open
  }, []);

  useEffect(() => {
    if (!playing) return;
    const t = setInterval(() => {
      idx.current = (idx.current + 1) % TIMESERIES_YEARS.length;
      dispatch(showOnlyYear(TIMESERIES_YEARS[idx.current]));
    }, SPEEDS[speed]);
    return () => clearInterval(t);
  }, [playing, speed, dispatch]);

  const go = (year) => { idx.current = TIMESERIES_YEARS.indexOf(year); dispatch(showOnlyYear(year)); };
  const step = (d) => go(TIMESERIES_YEARS[(TIMESERIES_YEARS.indexOf(current ?? TIMESERIES_YEARS[0]) + d + TIMESERIES_YEARS.length) % TIMESERIES_YEARS.length]);
  const area = series?.series.find((p) => p.x === current)?.y;
  const max = series ? Math.max(...series.series.map((p) => p.y)) : 1;

  return (
    <GlassPanel title="Snow & ice time-lapse" icon={History} onClose={() => { setPlaying(false); onClose(); }}>
      <div className="flex items-end justify-between">
        <div>
          <div className="text-[11px] uppercase tracking-wider text-muted">Showing</div>
          <div className="font-display text-4xl font-bold tabular-nums" style={{ color: current ? getLayer(`glacier-${current}`).color : undefined }}>{current ?? "—"}</div>
          <div className="text-xs text-muted">{area ? `${Math.round(area).toLocaleString()} km² snow & ice` : series === null ? "Measuring area…" : ""}</div>
        </div>
        <div className="flex items-center gap-1">
          <IconButton icon={SkipBack} label="Previous year" onClick={() => step(-1)} />
          <button type="button" onClick={() => setPlaying((p) => !p)} aria-label={playing ? "Pause time-lapse" : "Play time-lapse"}
            className="grid size-11 place-items-center rounded-xl bg-brand-grad text-white shadow-lg shadow-cyan-500/25">
            {playing ? <Pause size={20} /> : <Play size={20} />}
          </button>
          <IconButton icon={SkipForward} label="Next year" onClick={() => step(1)} />
        </div>
      </div>

      <input type="range" min={0} max={TIMESERIES_YEARS.length - 1} value={Math.max(0, TIMESERIES_YEARS.indexOf(current))}
        onChange={(e) => go(TIMESERIES_YEARS[Number(e.target.value)])} aria-label="Year"
        className="slider mt-4 w-full" style={{ "--val": `${(100 * Math.max(0, TIMESERIES_YEARS.indexOf(current))) / (TIMESERIES_YEARS.length - 1)}%` }} />

      {/* Area per year — click a bar to jump to that year */}
      <div className="mt-4 flex h-20 items-end gap-1" role="group" aria-label="Snow and ice area by year">
        {TIMESERIES_YEARS.map((y) => {
          const v = series?.series.find((p) => p.x === y)?.y;
          return (
            <button key={y} type="button" onClick={() => go(y)} title={v ? `${y}: ${Math.round(v).toLocaleString()} km²` : String(y)}
              className="group flex flex-1 flex-col items-center gap-1">
              <span className="w-full rounded-t-[4px] transition-all" style={{ height: `${v ? Math.max(8, (v / max) * 64) : 8}px`, background: getLayer(`glacier-${y}`).color, opacity: y === current ? 1 : 0.45 }} />
              <span className={`text-[9px] tabular-nums ${y === current ? "font-bold text-[var(--text)]" : "text-faint"}`}>{String(y).slice(2)}</span>
            </button>
          );
        })}
      </div>

      <div className="mt-4 flex items-center gap-2 text-xs text-muted">
        <Gauge size={14} /> Speed
        <GlassTabs value={speed} onChange={setSpeed} tabs={[{ value: "slow", label: "Slow" }, { value: "normal", label: "Normal" }, { value: "fast", label: "Fast" }]} />
      </div>
      <p className="mt-3 text-xs text-faint">Each frame is the GeoServer snow & ice raster for that year. The first loop downloads tiles; later loops play smoothly.</p>
    </GlassPanel>
  );
}
