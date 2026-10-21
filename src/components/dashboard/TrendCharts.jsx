import { useMemo, useState } from "react";
import { useDispatch } from "react-redux";
import { TrendingUp, RefreshCw, Sparkles } from "lucide-react";
import { GlassCard, GlassButton, GlassSkeleton } from "../ui/Glass";
import { snowIceSeries, glofStats } from "../../services/layerInsights";
import { openAssistant } from "../../store/slices/uiSlice";
import { scenarioAnalysis } from "../../services/snowTrends";

const fmtK = (v) => (v >= 1e6 ? `${(v / 1e6).toFixed(2)}M` : `${Math.round(v / 1000)}k`);

const signed = (n, d = 0) => { const v = n.toFixed(d); return Number(v) === 0 ? (0).toFixed(d) : `${n > 0 ? "+" : ""}${v}`; };

/**
 * Observed values, robust fitted trend and a damped scenario fan (lower / central / upper) to `until`,
 * with the natural year-to-year range and labelled expectations at the milestone years.
 */
function TrendChart({ sc, until, milestones, yFmt, unit, label, step = 1, xLabel = (x) => x }) {
  const [hover, setHover] = useState(null);
  const points = sc.points;
  const W = 640, H = 250, pad = { l: 52, r: 58, t: 16, b: 28 };
  const x0 = points[0].x, x1 = until;
  const future = [];
  for (let x = sc.xLast; x <= until; x += step) future.push(sc.at(x));
  const ys = [...points.map((p) => p.y), ...future.map((f) => f.rangeHi), ...future.map((f) => f.rangeLo)];
  const yMin = Math.max(0, Math.min(...ys) * 0.9), yMax = Math.max(...ys) * 1.05;
  const sx = (x) => pad.l + ((x - x0) / (x1 - x0)) * (W - pad.l - pad.r);
  const sy = (y) => H - pad.b - ((y - yMin) / (yMax - yMin || 1)) * (H - pad.t - pad.b);
  const area = (hiK, loK) => `${future.map((f, i) => `${i ? "L" : "M"}${sx(f.x)},${sy(f[hiK])}`).join("")}${[...future].reverse().map((f) => `L${sx(f.x)},${sy(f[loK])}`).join("")}Z`;
  const curve = (k) => future.map((f, i) => `${i ? "L" : "M"}${sx(f.x)},${sy(f[k])}`).join("");
  const ticks = 4;
  const xTicks = [...new Set([...points.map((p) => p.x).filter((_, i) => i % 2 === 0), ...milestones])];
  const marks = milestones.map((x) => sc.at(x));
  return (
    <figure className="relative">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label={label} onMouseLeave={() => setHover(null)}>
        {Array.from({ length: ticks + 1 }, (_, i) => yMin + ((yMax - yMin) * i) / ticks).map((v) => (
          <g key={v}>
            <line x1={pad.l} x2={W - pad.r} y1={sy(v)} y2={sy(v)} stroke="var(--border)" />
            <text x={pad.l - 8} y={sy(v) + 4} textAnchor="end" fontSize="10" fill="var(--text-faint)">{yFmt(v)}</text>
          </g>
        ))}
        {xTicks.map((x) => <text key={x} x={sx(x)} y={H - 8} textAnchor="middle" fontSize="10" fill="var(--text-faint)">{xLabel(x)}</text>)}
        <rect x={sx(sc.xLast)} y={pad.t} width={sx(x1) - sx(sc.xLast)} height={H - pad.t - pad.b} fill="var(--glass-hover)" opacity="0.4" />
        <text x={sx(sc.xLast) + 4} y={pad.t + 10} fontSize="10" fill="var(--text-faint)">projection →</text>
        <line x1={pad.l} x2={W - pad.r} y1={sy(sc.baseline)} y2={sy(sc.baseline)} stroke="#fbbf24" strokeDasharray="2 4" opacity="0.7" />
        <path d={area("rangeHi", "rangeLo")} fill="#8b5cf6" opacity="0.09" />
        <path d={area("upper", "lower")} fill="#8b5cf6" opacity="0.22" />
        <line x1={sx(x0)} y1={sy(sc.fitted(x0))} x2={sx(sc.xLast)} y2={sy(sc.anchor)} stroke="#f472b6" strokeWidth="1.5" strokeDasharray="6 4" />
        <path d={curve("upper")} fill="none" stroke="#34d399" strokeWidth="1.4" strokeDasharray="5 4" />
        <path d={curve("lower")} fill="none" stroke="#fb923c" strokeWidth="1.4" strokeDasharray="5 4" />
        <path d={curve("central")} fill="none" stroke="#a78bfa" strokeWidth="2.6" />
        <polyline points={points.map((p) => `${sx(p.x)},${sy(p.y)}`).join(" ")} fill="none" stroke="#22d3ee" strokeWidth="2" />
        {points.map((p) => (
          <g key={p.x} onMouseEnter={() => setHover({ x: p.x, obs: p.y })}>
            <circle cx={sx(p.x)} cy={sy(p.y)} r="11" fill="transparent" />
            <circle cx={sx(p.x)} cy={sy(p.y)} r={hover?.x === p.x ? 5.5 : 3.8} fill="#22d3ee" stroke="var(--bg)" strokeWidth="2" />
          </g>
        ))}
        {marks.map((m) => (
          <g key={m.x} onMouseEnter={() => setHover({ x: m.x, f: m })}>
            <circle cx={sx(m.x)} cy={sy(m.central)} r="12" fill="transparent" />
            <circle cx={sx(m.x)} cy={sy(m.central)} r={hover?.x === m.x ? 6 : 4.5} fill="#a78bfa" stroke="var(--bg)" strokeWidth="2" />
            <text x={sx(m.x)} y={sy(m.rangeHi) - 6} textAnchor="middle" fontSize="10" fontWeight="600" fill="#c4b5fd">{yFmt(m.central)}</text>
          </g>
        ))}
      </svg>
      {hover && (
        <div className="glass-strong pointer-events-none absolute rounded-lg px-2.5 py-1.5 text-xs" style={{ left: `${Math.min(80, Math.max(10, (sx(hover.x) / W) * 100))}%`, top: 0, transform: "translateX(-50%)" }}>
          <b>{xLabel(hover.x)}</b> · {hover.f ? "Expected" : "Observed"}
          {hover.f ? (
            <>
              <div>Central <b>{yFmt(hover.f.central)}</b> {unit} ({signed(sc.pct(hover.f.central))}% vs baseline)</div>
              <div className="text-muted">Scenarios {yFmt(hover.f.lower)}–{yFmt(hover.f.upper)} · single year {yFmt(hover.f.rangeLo)}–{yFmt(hover.f.rangeHi)}</div>
            </>
          ) : <div>{yFmt(hover.obs)} {unit}</div>}
        </div>
      )}
      <figcaption className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
        <span className="flex items-center gap-1.5"><span className="h-0.5 w-4 bg-cyan-400" /> Observed</span>
        <span className="flex items-center gap-1.5"><span className="w-4 border-t-2 border-dashed border-pink-400" /> Fitted trend</span>
        <span className="flex items-center gap-1.5"><span className="h-1 w-4 rounded bg-violet-400" /> Expected (central)</span>
        <span className="flex items-center gap-1.5"><span className="w-4 border-t-2 border-dashed border-emerald-400" /> Upper</span>
        <span className="flex items-center gap-1.5"><span className="w-4 border-t-2 border-dashed border-orange-400" /> Lower</span>
        <span className="flex items-center gap-1.5"><span className="h-2.5 w-4 rounded-sm bg-violet-500/15" /> Natural range (90%)</span>
      </figcaption>
    </figure>
  );
}

/** Milestone cards with the expected value, change and plausible range. */
function Expectations({ sc, milestones, yFmt, unit, xLabel = (x) => x }) {
  return (
    <div className="mt-3 grid grid-cols-3 gap-2 text-center text-xs">
      {milestones.map((x) => {
        const e = sc.at(x), pct = sc.pct(e.central);
        return (
          <div key={x} className="glass rounded-xl p-2.5">
            <div className="font-semibold text-violet-300">{xLabel(x)}</div>
            <div className="mt-0.5 font-display text-lg font-bold tabular-nums">{yFmt(e.central)} <span className="text-[10px] font-normal text-faint">{unit}</span></div>
            <div className={pct < -2 ? "text-amber-400" : pct > 2 ? "text-emerald-400" : "text-faint"}>{signed(pct)}% vs baseline</div>
            <div className="text-faint">range {yFmt(e.lower)}–{yFmt(e.upper)}</div>
          </div>
        );
      })}
    </div>
  );
}

const verdict = (sc, x, what, xLabel = (v) => v) => {
  const e = sc.at(x), pct = sc.pct(e.central);
  const dir = Math.abs(pct) < 3 ? "stay broadly stable" : pct < 0 ? `fall by about ${Math.abs(pct).toFixed(0)}%` : `rise by about ${pct.toFixed(0)}%`;
  const conf = sc.mk.significant ? "The trend is statistically significant (high confidence)." : "The trend is not statistically significant yet, so natural variability dominates (low confidence).";
  return `${what} is expected to ${dir} by ${x} compared with the ${xLabel(sc.baseYears[0])}–${xLabel(sc.baseYears[1])} baseline. ${conf}`;
};

export default function TrendCharts() {
  const dispatch = useDispatch();
  const [state, setState] = useState({ loading: false, snow: null, glof: null, error: null });
  const load = async () => {
    setState((s) => ({ ...s, loading: true, error: null }));
    const [snow, glof] = await Promise.allSettled([snowIceSeries(), glofStats()]);
    setState({
      loading: false,
      snow: snow.status === "fulfilled" ? snow.value : null,
      glof: glof.status === "fulfilled" ? glof.value : null,
      error: snow.status === "rejected" && glof.status === "rejected" ? "GeoServer could not be reached, so the trends can't be computed right now." : null,
    });
  };
  const glofPoints = state.glof ? Object.entries(state.glof.decades).filter(([d]) => +d >= 1950 && +d <= 2010).map(([d, c]) => ({ x: +d, y: c })) : null;
  const snowSc = useMemo(() => (state.snow?.series?.length >= 6 ? scenarioAnalysis(state.snow.series, { horizon: 2040 }) : null), [state.snow]);
  const glofSc = useMemo(() => (glofPoints?.length >= 4 ? scenarioAnalysis(glofPoints, { step: 10, horizon: 2040 }) : null), [state.glof]); // eslint-disable-line react-hooks/exhaustive-deps
  const decade = (x) => `${x}s`;

  return (
    <GlassCard className="p-5 lg:col-span-3">
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <TrendingUp size={17} className="text-cyan-400" />
        <h2 className="font-display font-semibold">Trends & projections from NDMA data</h2>
        <div className="ms-auto flex gap-2">
          <GlassButton variant="primary" icon={RefreshCw} loading={state.loading} onClick={load}>{state.snow || state.glof ? "Recompute" : "Compute trends"}</GlassButton>
          <GlassButton variant="accent" icon={Sparkles} onClick={() => dispatch(openAssistant({ layerId: "glacier-2026", prompt: "Explain the snow & ice cover trend in the portal's data and give a future outlook for 2030, 2050 and 2100 for the HKH and Pakistan." }))}>AI outlook</GlassButton>
        </div>
      </div>
      {!state.snow && !state.glof && !state.loading && !state.error && (
        <p className="text-sm text-muted">Measures snow & ice area in each yearly raster (2016–2026) and counts GLOF events per decade from the GeoServer inventory, then fits a trend line and extends it forward.</p>
      )}
      {state.error && <p className="text-sm text-amber-400">{state.error}</p>}
      {state.loading && <div className="grid gap-4 md:grid-cols-2"><GlassSkeleton className="h-64" /><GlassSkeleton className="h-64" /></div>}
      {!state.loading && (state.snow || state.glof) && (
        <div className="grid gap-6 md:grid-cols-2">
          {snowSc && (
            <div>
              <h3 className="text-sm font-semibold">HKH snow & ice cover (km²) → 2040</h3>
              <p className="mb-2 text-xs text-muted">Trend {signed(snowSc.pctPerDecade, 1)}%/decade (90% CI {snowSc.pctPerDecadeLo.toFixed(1)} to {snowSc.pctPerDecadeHi.toFixed(1)}) · Mann–Kendall p = {snowSc.mk.p.toFixed(2)}</p>
              <TrendChart sc={snowSc} until={2040} milestones={[2030, 2035, 2040]} yFmt={fmtK} unit="km²" label="Snow and ice cover by year with scenarios to 2040" />
              <Expectations sc={snowSc} milestones={[2030, 2035, 2040]} yFmt={fmtK} unit="km²" />
              <p className="mt-2 text-xs text-muted">{verdict(snowSc, 2040, "Snow & ice cover")} A single year can still swing between {fmtK(snowSc.at(2030).rangeLo)} and {fmtK(snowSc.at(2030).rangeHi)} km², as {state.snow.series.reduce((p, q) => (q.y > p.y ? q : p)).x} showed.</p>
            </div>
          )}
          {glofSc && (
            <div>
              <h3 className="text-sm font-semibold">Recorded GLOF events per decade → 2040s</h3>
              <p className="mb-2 text-xs text-muted">Trend {signed(glofSc.ci.slope * 10, 1)} events per decade, each decade · Mann–Kendall p = {glofSc.mk.p.toFixed(2)} · older events under-recorded</p>
              <TrendChart sc={glofSc} until={2040} step={10} milestones={[2020, 2030, 2040]} yFmt={(v) => Math.round(v).toString()} unit="events" xLabel={decade} label="GLOF events per decade with scenarios to the 2040s" />
              <Expectations sc={glofSc} milestones={[2020, 2030, 2040]} yFmt={(v) => Math.round(v).toString()} unit="events" xLabel={decade} />
              <p className="mt-2 text-xs text-muted">{verdict(glofSc, 2040, "The number of recorded GLOF events per decade", decade).replace("by 2040", "in the 2040s")} Part of the historical rise reflects better monitoring, so treat the upper scenario as a planning case for warming-driven lake growth.</p>
            </div>
          )}
        </div>
      )}
      <p className="mt-4 text-xs text-faint">Trend lines are statistical extrapolations of the portal's own maps, not climate-model forecasts. Use the AI outlook for published scenario projections (ICIMOD, IPCC).</p>
    </GlassCard>
  );
}
