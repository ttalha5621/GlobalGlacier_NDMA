import { useState } from "react";
import { useDispatch } from "react-redux";
import { ScanSearch, Sparkles, Mountain, TriangleAlert, Snowflake, CloudRain } from "lucide-react";
import { GlassButton } from "../ui/Glass";
import { analyseArea } from "../../services/aoiAnalysis";
import { openAssistant } from "../../store/slices/uiSlice";
import { getLayer } from "./mapLayers";

const Stat = ({ icon: Icon, label, value, sub, color }) => (
  <div className="glass-soft rounded-xl p-2.5">
    <div className="flex items-center gap-1.5 text-[11px] text-muted"><Icon size={12} style={{ color }} />{label}</div>
    <div className="font-display text-lg font-semibold">{value}</div>
    {sub && <div className="truncate text-[10.5px] text-faint" title={sub}>{sub}</div>}
  </div>
);

/** Runs the area analysis for the drawn polygon and shows the results. */
export default function AoiResults({ coords }) {
  const dispatch = useDispatch();
  const [res, setRes] = useState(null);
  const [busy, setBusy] = useState(false);
  const run = async () => { setBusy(true); setRes(await analyseArea(coords)); setBusy(false); };

  if (!res) {
    return (
      <GlassButton variant="primary" icon={ScanSearch} loading={busy} className="mt-3 w-full" onClick={run}>
        {busy ? "Analysing GLOF, glaciers, snow & weather…" : "Analyse this area"}
      </GlassButton>
    );
  }
  const max = res.snow ? Math.max(...res.snow.series.map((p) => p.y), 1) : 1;
  return (
    <div className="mt-3 space-y-2.5" aria-live="polite">
      <div className="grid grid-cols-2 gap-2">
        <Stat icon={TriangleAlert} color="#f97316" label="GLOF events" value={res.glof?.count ?? "—"} sub={res.glof?.count ? `latest ${res.glof.latest} · ${res.glof.types[0]?.[0]}` : "none recorded"} />
        <Stat icon={Mountain} color="#38bdf8" label="Glaciers" value={res.glaciers ? res.glaciers.count.toLocaleString() : "—"} sub={res.glaciers ? (res.glaciers.change?.n ? `${res.glaciers.change.shrunkPct.toFixed(0)}% of re-surveyed shrank` : `${Math.round(res.glaciers.area).toLocaleString()} km² of ice`) : "unavailable"} />
      </div>
      {res.snow && (
        <div className="glass-soft rounded-xl p-2.5">
          <div className="flex items-center gap-1.5 text-[11px] text-muted"><Snowflake size={12} className="text-cyan-400" />Snow & ice cover 2016–2026</div>
          <div className="mt-1.5 flex h-12 items-end gap-0.5">
            {res.snow.series.map((p) => (
              <span key={p.x} title={`${p.x}: ${Math.round(p.y).toLocaleString()} km²`} className="flex-1 rounded-t-[3px]"
                style={{ height: `${Math.max(6, (p.y / max) * 48)}px`, background: getLayer(`glacier-${p.x}`).color }} />
            ))}
          </div>
          <div className="mt-1 text-[10.5px] text-faint">Trend {res.snow.trend.slope >= 0 ? "+" : ""}{Math.round(res.snow.trend.slope).toLocaleString()} km²/yr · R² {res.snow.trend.r2.toFixed(2)}</div>
        </div>
      )}
      {res.weather && (
        <div className="glass-soft rounded-xl p-2.5">
          <div className="flex items-center gap-1.5 text-[11px] text-muted"><CloudRain size={12} className="text-blue-400" />7-day forecast at centre · {res.weather.source}</div>
          <div className="mt-1.5 grid grid-cols-7 gap-0.5 text-center">
            {res.weather.days.map((d) => (
              <div key={d.date} className="rounded-md bg-[var(--glass-hover)] py-1 text-[10px]" title={d.date}>
                <div className="font-semibold">{Math.round(d.tmax)}°</div>
                <div className="text-faint">{d.precip}</div>
              </div>
            ))}
          </div>
        </div>
      )}
      {res.failed > 0 && <p className="text-[11px] text-amber-400">{res.failed} part(s) of the analysis could not be computed (service unreachable).</p>}
      <GlassButton variant="accent" icon={Sparkles} className="w-full"
        onClick={() => dispatch(openAssistant({ context: res.text, prompt: "Write an NDMA situation brief for the area I drew on the map: hazards (GLOF history), glacier and snow/ice status and trend, the 7-day weather outlook, the future outlook, and recommended actions." }))}>
        AI situation brief
      </GlassButton>
      <button type="button" onClick={() => setRes(null)} className="w-full text-center text-[11px] text-muted hover:underline">Run again</button>
    </div>
  );
}
