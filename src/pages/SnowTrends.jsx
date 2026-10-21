import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useDispatch } from "react-redux";
import { motion } from "framer-motion";
import { TrendingDown, TrendingUp, Minus, Snowflake, Droplets, Sparkles, Download, RefreshCw, Info } from "lucide-react";
import PageShell from "../components/layout/PageShell";
import { GlassCard, GlassButton, GlassTabs, GlassBadge, GlassSkeleton } from "../components/ui/Glass";
import TrendLineChart from "../components/charts/TrendLineChart";
import ScenarioChart from "../components/charts/ScenarioChart";
import MonthlyTrendStrip from "../components/charts/MonthlyTrendStrip";
import SeasonalChart from "../components/charts/SeasonalChart";
import FutureOutlook from "../components/charts/FutureOutlook";
import { REGIONS, DATASETS, HORIZON, loadSeries, isCached, analyseSeries, summarise, saveSummary } from "../services/snowTrends";
import { openAssistant } from "../store/slices/uiSlice";

const KEYS = ["modis", "smap"];
const FMT = {
  modis: (v) => (v >= 1e6 ? `${(v / 1e6).toFixed(2)}M` : v >= 1e3 ? `${Math.round(v / 1e3)}k` : Math.round(v).toString()),
  smap: (v) => (v >= 100 ? Math.round(v).toString() : v.toFixed(1)),
};
const FULL = { modis: (v) => Math.round(v).toLocaleString(), smap: (v) => v.toLocaleString(undefined, { maximumFractionDigits: 1 }) };
const COLOR = { modis: "#22d3ee", smap: "#38bdf8" };
const signed = (n, d = 1) => { const v = n.toFixed(d); return Number(v) === 0 ? (0).toFixed(d) : `${n > 0 ? "+" : ""}${v}`; };

function Kpi({ label, value, sub, tone, icon: Icon }) {
  return (
    <div className="glass rounded-2xl p-4">
      <div className="flex items-center justify-between text-xs text-muted">{label}{Icon && <Icon size={15} className={tone} />}</div>
      <div className="mt-1.5 font-display text-2xl font-bold tracking-tight">{value}</div>
      {sub && <div className="mt-0.5 text-xs text-faint">{sub}</div>}
    </div>
  );
}

const direction = (m) => {
  if (!m.mk.significant) return { icon: Minus, tone: "text-slate-400", badge: "slate", text: "No significant trend" };
  return m.ci.slope < 0
    ? { icon: TrendingDown, tone: "text-amber-400", badge: "red", text: "Significant decline" }
    : { icon: TrendingUp, tone: "text-emerald-400", badge: "emerald", text: "Significant increase" };
};

/** All categories side by side: each has its own trend and its own 2030 / 2038 scenarios. */
function CategoryTable({ metrics, active, onPick, full, unit }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[680px] text-sm">
        <thead className="text-left text-xs text-muted">
          <tr>
            <th className="py-2 pr-3 font-medium">Category</th>
            <th className="py-2 pr-3 font-medium">Baseline</th>
            <th className="py-2 pr-3 font-medium">Trend /decade (90% CI)</th>
            <th className="py-2 pr-3 font-medium">2030 central</th>
            <th className="py-2 pr-3 font-medium">{HORIZON} lower · central · upper</th>
            <th className="py-2 font-medium">vs baseline</th>
          </tr>
        </thead>
        <tbody>
          {metrics.map((m) => {
            const d = direction(m), end = m.at(HORIZON), sel = m.id === active;
            return (
              <tr key={m.id} onClick={() => onPick(m.id)} className={`cursor-pointer border-t border-[var(--glass-border)] transition-colors hover:bg-[var(--glass-hover)] ${sel ? "bg-[var(--glass-hover)]" : ""}`}>
                <td className="py-2.5 pr-3 font-medium"><span className="inline-flex items-center gap-1.5"><d.icon size={14} className={d.tone} />{m.label}</span></td>
                <td className="py-2.5 pr-3 tabular-nums text-muted">{full(m.baseline)} <span className="text-faint">({m.baseYears[0]}–{m.baseYears[1]})</span></td>
                <td className="py-2.5 pr-3 tabular-nums">{signed(m.pctPerDecade)}% <span className="text-faint">({m.pctPerDecadeLo.toFixed(1)} to {m.pctPerDecadeHi.toFixed(1)})</span>{m.mk.significant && <span className="ml-1 text-red-400">●</span>}</td>
                <td className="py-2.5 pr-3 tabular-nums">{full(m.at(2030).central)}</td>
                <td className="py-2.5 pr-3 tabular-nums"><span className="text-orange-400">{full(end.lower)}</span> · <b>{full(end.central)}</b> · <span className="text-emerald-400">{full(end.upper)}</span> <span className="text-faint">{unit}</span></td>
                <td className={`py-2.5 tabular-nums font-semibold ${m.pct(end.central) < 0 ? "text-amber-400" : "text-emerald-400"}`}>{signed(m.pct(end.central), 0)}%</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <p className="mt-2 text-xs text-faint">● = statistically significant (Mann–Kendall, 90%). Click a row to open its scenario chart.</p>
    </div>
  );
}

function Loading({ k, state }) {
  const ds = DATASETS[k];
  const [d, t] = state?.progress || [0, 0];
  return (
    <GlassCard className="p-5">
      <div className="mb-3 flex items-center gap-2 font-display font-semibold">{k === "modis" ? <Snowflake size={17} className="text-cyan-400" /> : <Droplets size={17} className="text-sky-400" />}{ds.label}</div>
      {state?.error ? (
        <p className="text-sm text-amber-400">{state.error}</p>
      ) : (
        <>
          <p className="mb-3 text-xs text-muted">
            {state?.cached ? "Updating from cache…" : `Decoding NASA imagery${t ? ` — ${d}/${t} months` : "…"} (first visit only; results are cached on this device and refreshed daily).`}
          </p>
          <div className="mb-3 h-1.5 overflow-hidden rounded-full bg-[var(--glass-hover)]"><div className="h-full bg-brand-grad transition-all duration-300" style={{ width: `${t ? (100 * d) / t : 3}%` }} /></div>
          <GlassSkeleton className="h-64" />
        </>
      )}
    </GlassCard>
  );
}

function DatasetSection({ k, region, state }) {
  const ds = DATASETS[k];
  const a = state?.analysis;
  const fmt = FMT[k], full = FULL[k];
  const [metricId, setMetricId] = useState(null);
  const metric = a?.metrics.find((m) => m.id === metricId) || a?.metrics[0];
  const cycle = useMemo(() => (a ? a.projectedCycle(HORIZON) : null), [a]);
  if (!a) return <Loading k={k} state={state} />;

  const headline = a.metrics[0];
  const hd = direction(headline);
  const end = metric.at(HORIZON);
  const declining = a.monthly.filter((m) => m.pctPerDecade < 0).length;
  const sigMonths = a.monthly.filter((m) => m.mk.significant);

  return (
    <motion.section initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
      <div className="flex flex-wrap items-end gap-2">
        <h2 className="flex items-center gap-2 font-display text-xl font-semibold">{k === "modis" ? <Snowflake size={19} className="text-cyan-400" /> : <Droplets size={19} className="text-sky-400" />}{ds.label} · {REGIONS[region].label}</h2>
        <span className="text-xs text-muted">{ds.source} · {a.period[0]}–{a.period[1]}</span>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi label={`Latest (${a.latest.date.slice(0, 7)})`} value={`${full(a.latest.y)} ${ds.unit}`}
          sub={a.anomaly !== null ? `${signed(a.anomaly, 0)}% vs this month's long-term average` : ""} />
        <Kpi label={`${headline.label} trend`} icon={hd.icon} tone={hd.tone} value={`${signed(headline.pctPerDecade)}%/decade`}
          sub={`${hd.text} · p = ${headline.mk.p.toFixed(3)}`} />
        <Kpi label="Months declining" value={`${declining} of 12`}
          sub={sigMonths.length ? `Significant: ${sigMonths.map((m) => m.name).join(", ")}` : "No single month significant yet"} />
        <Kpi label={`${headline.label} ${HORIZON}`} value={`${full(headline.at(HORIZON).central)} ${ds.unit}`}
          sub={`${signed(headline.pct(headline.at(HORIZON).central), 0)}% vs baseline · range ${full(headline.at(HORIZON).lower)}–${full(headline.at(HORIZON).upper)}`} />
      </div>

      <GlassCard className="p-5">
        <div className="mb-1 text-sm font-semibold">Future expectations · {REGIONS[region].label}</div>
        <p className="mb-3 text-xs text-muted">What the observed trends imply for each season in the coming years. Confidence is high only where the trend is statistically significant; otherwise natural year-to-year swings are larger than the trend.</p>
        <FutureOutlook a={a} horizon={HORIZON} full={full} unit={ds.unit} />
      </GlassCard>

      <GlassCard className="p-5">
        <div className="mb-1 text-sm font-semibold">Outlook by category — each season has its own trend and future</div>
        <p className="mb-3 text-xs text-muted">Snow behaves differently through the year, so every category is analysed separately. Scenarios use Sen's slope (central) and its 90% confidence bounds (lower / upper), starting from the latest fitted level and extrapolated as a damped trend — shorter, noisier records are damped more, and trends that are not statistically significant are halved in the central scenario.</p>
        <CategoryTable metrics={a.metrics} active={metric.id} onPick={setMetricId} full={full} unit={ds.unit} />
      </GlassCard>

      <GlassCard className="p-5">
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <GlassTabs value={metric.id} onChange={setMetricId} tabs={a.metrics.map((m) => ({ value: m.id, label: m.label }))} />
        </div>
        <div className="mb-1 flex flex-wrap items-center gap-2 text-sm font-semibold">
          {metric.label} → {HORIZON}
          <GlassBadge tone={direction(metric).badge}>{signed(metric.pctPerDecade)}%/decade · p = {metric.mk.p.toFixed(3)}</GlassBadge>
          <GlassBadge tone="purple">{HORIZON}: {full(end.central)} {ds.unit} ({signed(metric.pct(end.central), 0)}%)</GlassBadge>
        </div>
        <p className="mb-3 text-xs text-muted">{metric.note} The fan shows the plausible range: <span className="text-emerald-400">upper</span>, <span className="text-violet-400">central</span> and <span className="text-orange-400">lower</span> scenarios.</p>
        <ScenarioChart key={`${k}-${metric.id}`} metric={metric} horizon={HORIZON} unit={ds.unit} fmt={fmt} color={COLOR[k]} label={`${metric.label} by year with scenarios to ${HORIZON}`} />
        <div className="mt-3 grid grid-cols-3 gap-2 text-center text-xs">
          {[["lower", "Lower", "text-orange-400"], ["central", "Central", "text-violet-400"], ["upper", "Upper", "text-emerald-400"]].map(([key, lbl, tone]) => (
            <div key={key} className="glass rounded-xl p-2.5">
              <div className={`font-semibold ${tone}`}>{lbl} {HORIZON}</div>
              <div className="mt-0.5 font-display text-lg font-bold tabular-nums">{full(end[key])} <span className="text-xs font-normal text-faint">{ds.unit}</span></div>
              <div className="text-faint">{signed(metric.pct(end[key]), 0)}% vs baseline · 2030: {full(metric.at(2030)[key])}</div>
            </div>
          ))}
        </div>
      </GlassCard>

      <GlassCard className="p-5">
        <div className="mb-1 text-sm font-semibold">Monthly {ds.label.toLowerCase()} with month-by-month projection to {HORIZON}</div>
        <p className="mb-3 text-xs text-muted">Each calendar month is projected with its own trend from the recent {a.recentYears[0]}–{a.recentYears.at(-1)} level, so the season's shape changes over time. Blue and orange lines track each year's seasonal peak and minimum (dashed = projected), and the thick dashed violet line is the projected 12-month mean; the dark band is the trend uncertainty and the light band is where an individual month could fall given natural year-to-year swings.</p>
        <TrendLineChart series={state.series} rolling={a.roll} projection={a.projection} projectionMean={a.projectionMean} horizon={HORIZON} unit={ds.unit} fmt={fmt} color={COLOR[k]}
          label={`Monthly ${ds.label} ${REGIONS[region].label} with projection`} />
      </GlassCard>

      <div className="grid gap-4 xl:grid-cols-[1fr_1fr]">
        <GlassCard className="p-5">
          <div className="mb-1 text-sm font-semibold">Which months are changing?</div>
          <p className="mb-3 text-xs text-muted">Trend for each calendar month across all years (%/decade).</p>
          <MonthlyTrendStrip monthly={a.monthly} />
        </GlassCard>
        <GlassCard className="p-5">
          <div className="mb-1 text-sm font-semibold">Seasonal cycle: then, now and {HORIZON}</div>
          <p className="mb-3 text-xs text-muted">Shows whether snow builds later or melts earlier, and where that is heading.</p>
          <SeasonalChart
            early={a.monthly.map((m) => m.earlyMean)} recent={a.monthly.map((m) => m.recent)} projected={cycle}
            earlyLabel={`${a.earlyYears[0]}–${a.earlyYears.at(-1)}`} recentLabel={`${a.recentYears[0]}–${a.recentYears.at(-1)}`} projectedLabel={`${HORIZON} projected`}
            unit={ds.unit} fmt={fmt} label="Seasonal cycle comparison" />
        </GlassCard>
      </div>
    </motion.section>
  );
}

async function loadOne(k, reg, signal, set) {
  try {
    const series = await loadSeries(k, reg, { signal, onProgress: (d, t) => !signal.aborted && set((s) => ({ ...s, [k]: { ...s[k], progress: [d, t] } })) });
    if (signal.aborted) return;
    if (series.length < 24) throw new Error("too little data");
    const analysis = analyseSeries(series, k);
    saveSummary(k, summarise(k, reg, analysis));
    set((s) => ({ ...s, [k]: { series, analysis } }));
  } catch {
    if (!signal.aborted) set((s) => ({ ...s, [k]: { error: "NASA GIBS could not be reached or returned too little data. Check the internet connection and press Refresh." } }));
  }
}

export default function SnowTrends() {
  const dispatch = useDispatch();
  const [region, setRegion] = useState("uib");
  const [data, setData] = useState({});
  const ctrl = useRef(null);

  const run = useCallback(async (reg) => {
    ctrl.current?.abort();
    const c = new AbortController();
    ctrl.current = c;
    setData(Object.fromEntries(KEYS.map((k) => [k, { cached: isCached(k, reg) }])));
    // Both datasets load in parallel; each renders as soon as it is ready.
    await Promise.all(KEYS.map((k) => loadOne(k, reg, c.signal, setData)));
    if (c.signal.aborted) return;
    // Warm the other regions' caches in the background so switching tabs is instant.
    const idle = window.requestIdleCallback || ((fn) => setTimeout(fn, 1500));
    idle(async () => {
      for (const r of Object.keys(REGIONS)) {
        for (const k of KEYS) {
          if (c.signal.aborted) return;
          if (r !== reg && !isCached(k, r)) await loadSeries(k, r, { signal: c.signal }).catch(() => {});
        }
      }
    });
  }, []);

  useEffect(() => { const t = setTimeout(() => run(region), 0); return () => { clearTimeout(t); ctrl.current?.abort(); }; }, [region, run]);

  const ready = KEYS.some((k) => data[k]?.analysis);
  const context = () => KEYS.filter((k) => data[k]?.analysis).map((k) => summarise(k, region, data[k].analysis)).join("\n\n");
  const csv = () => {
    const rows = [["dataset", "region", "date", "value", "unit"]];
    KEYS.forEach((k) => data[k]?.series?.forEach((p) => rows.push([k, region, p.date, p.y.toFixed(3), DATASETS[k].unit])));
    rows.push([]);
    rows.push(["dataset", "category", "baseline", "trend_pct_per_decade", "mk_p", "2030_central", `${HORIZON}_lower`, `${HORIZON}_central`, `${HORIZON}_upper`]);
    KEYS.forEach((k) => data[k]?.analysis?.metrics.forEach((m) => {
      const e = m.at(HORIZON);
      rows.push([k, m.label, m.baseline.toFixed(2), m.pctPerDecade.toFixed(2), m.mk.p.toFixed(4), m.at(2030).central.toFixed(2), e.lower.toFixed(2), e.central.toFixed(2), e.upper.toFixed(2)]);
    }));
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([rows.map((r) => r.join(",")).join("\n")], { type: "text/csv" }));
    a.download = `ndma-snow-trends-${region}.csv`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };

  return (
    <PageShell wide title="Snow Trends & Outlook" icon={TrendingDown}
      subtitle={`25+ years of NASA MODIS snow cover and 10+ years of SMAP snow water — seasonal trends, significance and scenarios to ${HORIZON}.`}
      actions={<>
        <GlassTabs value={region} onChange={setRegion} tabs={Object.entries(REGIONS).map(([value, r]) => ({ value, label: r.label }))} />
        <GlassButton icon={RefreshCw} onClick={() => run(region)}>Refresh</GlassButton>
        <GlassButton icon={Download} disabled={!ready} onClick={csv}>CSV</GlassButton>
        <GlassButton variant="accent" icon={Sparkles} disabled={!ready}
          onClick={() => dispatch(openAssistant({ layerId: "snow-cover-monthly", context: context(), prompt: `Using these NASA MODIS and SMAP trend results for the ${REGIONS[region].label}, give a future analysis for the next 10–12 years (to ${HORIZON}) and beyond, category by category (annual, winter peak, spring melt season, late-summer ice, SMAP storage): current state, observed trends and significance, lower/central/upper scenarios, which months are changing, what it means for Indus water supply, floods, droughts and GLOF risk in Pakistan, recommended NDMA actions, and confidence & caveats.` }))}>
          AI future analysis
        </GlassButton>
      </>}>
      <GlassCard className="mb-5 flex gap-3 p-4 text-xs text-muted">
        <Info size={16} className="mt-0.5 shrink-0 text-cyan-400" />
        <p>
          Values are measured from NASA GIBS imagery decoded with NASA's official colour maps: <b className="text-[var(--text)]">snow-covered area</b> = Σ(pixel area × snow-cover %) from MODIS Terra monthly snow cover;
          <b className="text-[var(--text)]"> snow water storage</b> = Σ(pixel area × snow mass) from SMAP L4 on the 15th of each month. Scenarios extend the observed statistical trends — they are not climate-model forecasts; use them alongside published scenarios (ICIMOD, IPCC) shown by the AI analysis.
        </p>
      </GlassCard>
      <div className="space-y-8">
        {KEYS.map((k) => <DatasetSection key={`${k}-${region}`} k={k} region={region} state={data[k]} />)}
      </div>
    </PageShell>
  );
}
