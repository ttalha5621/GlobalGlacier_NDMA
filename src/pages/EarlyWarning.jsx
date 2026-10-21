import { useCallback, useEffect, useRef, useState } from "react";
import { useDispatch } from "react-redux";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { Siren, RefreshCw, Sparkles, MapPinned, CloudRain, ThermometerSun, Info } from "lucide-react";
import PageShell from "../components/layout/PageShell";
import { GlassCard, GlassButton, GlassBadge, GlassSkeleton } from "../components/ui/Glass";
import { runGlofWatch, watchToText } from "../services/glofWarning";
import { openAssistant, notify } from "../store/slices/uiSlice";
import { setLayerVisible } from "../store/slices/mapSlice";
import { flyTo } from "../services/mapService";
import { cx } from "../utils/cx";

const LEVEL = {
  high: { tone: "red", label: "High", cell: "bg-red-500/80 text-white" },
  moderate: { tone: "amber", label: "Moderate", cell: "bg-amber-400/80 text-slate-900" },
  low: { tone: "emerald", label: "Low", cell: "bg-emerald-500/25 text-[var(--text)]" },
  unknown: { tone: "slate", label: "No data", cell: "bg-slate-500/20" },
};
const dayName = (d) => new Date(`${d}T12:00:00`).toLocaleDateString(undefined, { weekday: "short", day: "numeric" });

export default function EarlyWarning() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [state, setState] = useState({ loading: true, results: [], progress: [0, 0], updated: null, error: null });
  const ctrl = useRef(null);

  const run = useCallback(async () => {
    ctrl.current?.abort();
    ctrl.current = new AbortController();
    setState((s) => ({ ...s, loading: true, error: null, progress: [0, 0] }));
    try {
      const results = await runGlofWatch({ signal: ctrl.current.signal, onProgress: (d, t) => setState((s) => ({ ...s, progress: [d, t] })) });
      setState({ loading: false, results, progress: [0, 0], updated: new Date(), error: null });
      const high = results.filter((r) => r.level === "high").length;
      if (high) dispatch(notify({ type: "warning", title: `GLOF watch: ${high} high-risk lake${high > 1 ? "s" : ""}`, message: "Heat or heavy rain is forecast at lakes with a history of outbursts. Review the Early Warning page." }));
    } catch (e) {
      if (e?.name === "AbortError") return;
      setState((s) => ({ ...s, loading: false, error: "The GLOF inventory or the weather service could not be reached. Check the GeoServer connection and internet access, then try again." }));
    }
  }, [dispatch]);

  // Start on open (deferred so the first render shows the loading state).
  useEffect(() => { const t = setTimeout(run, 0); return () => { clearTimeout(t); ctrl.current?.abort(); }; }, [run]);

  const showOnMap = (site) => {
    dispatch(setLayerVisible({ id: "glof-events", visible: true }));
    navigate("/map/glof");
    setTimeout(() => flyTo({ center: [site.lon, site.lat], zoom: 11.5, pitch: 50 }), 500);
  };
  const counts = ["high", "moderate", "low"].map((l) => state.results.filter((r) => r.level === l).length);
  const source = state.results.find((r) => r.source)?.source;

  return (
    <PageShell wide title="GLOF Early Warning" icon={Siren}
      subtitle="7-day heat and rain outlook at Pakistan's most outburst-prone glacial lakes, scored with transparent rules."
      actions={<>
        <GlassButton icon={RefreshCw} loading={state.loading} onClick={run}>Refresh forecast</GlassButton>
        <GlassButton variant="accent" icon={Sparkles} disabled={!state.results.length}
          onClick={() => dispatch(openAssistant({ layerId: "glof", context: watchToText(state.results), prompt: "Write a GLOF early-warning bulletin for NDMA from this 7-day watch: which lakes need attention and when, why, recommended actions for PDMA Gilgit-Baltistan / KP and communities, and caveats." }))}>
          AI bulletin
        </GlassButton>
      </>}>

      <div className="mb-5 grid grid-cols-2 gap-3 md:grid-cols-4">
        {[["Lakes monitored", state.results.length, "from GeoServer GLOF inventory", "linear-gradient(135deg,#2563eb,#06b6d4)"],
          ["High risk", counts[0], "score ≥ 4 on any day", "linear-gradient(135deg,#ef4444,#f97316)"],
          ["Moderate", counts[1], "score 2–3", "linear-gradient(135deg,#f59e0b,#eab308)"],
          ["Low", counts[2], "score 0–1", "linear-gradient(135deg,#059669,#22c55e)"]].map(([label, v, hint, grad], i) => (
          <motion.div key={label} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }} className="glass rounded-2xl p-4">
            <div className="flex items-center justify-between text-xs text-muted">{label}<span className="size-2.5 rounded-full" style={{ background: grad }} /></div>
            <div className="mt-2 font-display text-3xl font-bold">{state.loading && !state.results.length ? "…" : v}</div>
            <div className="text-xs text-faint">{hint}</div>
          </motion.div>
        ))}
      </div>

      <GlassCard className="mb-4 flex gap-3 p-4 text-xs text-muted">
        <Info size={16} className="mt-0.5 shrink-0 text-cyan-400" />
        <p>
          <b className="text-[var(--text)]">How the score works:</b> forecast max temperature corrected to the lake's height (6.5 °C/km) — ≥3 °C +1, ≥8 °C +2; daily rain ≥8 mm +1, ≥20 mm +2; lake has burst ≥3 times +1; June–September +1.
          High ≥ 4 · Moderate 2–3 · Low 0–1. Forecast: {source || "MET Norway / Open-Meteo"}{state.updated ? ` · updated ${state.updated.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}` : ""}.
          <span className="text-amber-400"> Advisory decision-support only — not an official PMD/NDMA warning.</span>
        </p>
      </GlassCard>

      {state.error && <GlassCard className="mb-4 p-4 text-sm text-amber-400">{state.error}</GlassCard>}
      {state.loading && (
        <div className="space-y-2">
          <p className="text-xs text-muted">Fetching forecasts {state.progress[1] ? `${state.progress[0]}/${state.progress[1]}` : "…"}</p>
          {Array.from({ length: 5 }, (_, i) => <GlassSkeleton key={i} className="h-16" />)}
        </div>
      )}

      {!state.loading && state.results.length > 0 && (
        <ul className="space-y-2">
          {state.results.map((r) => {
            const L = LEVEL[r.level] || LEVEL.unknown;
            return (
              <li key={r.id} className="glass flex flex-wrap items-center gap-4 rounded-2xl p-3.5">
                <div className="min-w-56 flex-1">
                  <div className="flex items-center gap-2">
                    <GlassBadge tone={L.tone}>{L.label}</GlassBadge>
                    <span className="font-semibold">{r.name}</span>
                  </div>
                  <div className="mt-1 text-xs text-muted">
                    {r.basin} basin · {r.lakeType} · {r.elev ? `${r.elev.toLocaleString()} m` : "elev. n/a"} · {r.events} past event{r.events > 1 ? "s" : ""}{r.lastYear ? ` (last ${r.lastYear})` : ""}
                  </div>
                  {r.peak && r.peak.reasons.length > 0 && (
                    <div className="mt-1 text-xs text-faint">Peak {dayName(r.peak.date)}: {r.peak.reasons.join(" · ")}</div>
                  )}
                </div>
                <div className="flex gap-1" role="list" aria-label={`7-day outlook for ${r.name}`}>
                  {r.days.map((d) => (
                    <div key={d.date} role="listitem" title={`${dayName(d.date)} — lake ${d.lakeTmax.toFixed(1)} °C, rain ${d.precip} mm, score ${d.score}`}
                      className={cx("w-12 rounded-lg px-1 py-1.5 text-center", LEVEL[d.level].cell)}>
                      <div className="text-[9.5px] opacity-80">{dayName(d.date)}</div>
                      <div className="flex items-center justify-center gap-0.5 text-[11px] font-semibold"><ThermometerSun size={10} />{Math.round(d.lakeTmax)}°</div>
                      <div className="flex items-center justify-center gap-0.5 text-[10px] opacity-90"><CloudRain size={10} />{d.precip}</div>
                    </div>
                  ))}
                  {r.error && <span className="text-xs text-faint">Forecast unavailable</span>}
                </div>
                <GlassButton icon={MapPinned} onClick={() => showOnMap(r)}>Map</GlassButton>
              </li>
            );
          })}
        </ul>
      )}
    </PageShell>
  );
}
