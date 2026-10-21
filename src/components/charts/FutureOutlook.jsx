import { useState } from "react";
import { TrendingDown, TrendingUp, Minus, CalendarRange } from "lucide-react";
import { GlassBadge } from "../ui/Glass";

const signed = (n, d = 0) => { const v = n.toFixed(d); return Number(v) === 0 ? (0).toFixed(d) : `${n > 0 ? "+" : ""}${v}`; };

/** Plain-language outlook for one category. */
function outlookFor(m, year) {
  const e = m.at(year);
  const change = m.pct(e.central);
  const lowPct = m.pct(e.lower), highPct = m.pct(e.upper);
  const dir = Math.abs(change) < 3 ? "stable" : change < 0 ? "down" : "up";
  const confidence = m.mk.significant ? "high" : lowPct < 0 && highPct > 0 ? "low" : "medium";
  const verb = dir === "stable" ? "stay broadly stable" : dir === "down" ? "decline" : "increase";
  return { e, change, dir, confidence, verb, lowPct, highPct };
}

const DIR = {
  down: { icon: TrendingDown, tone: "text-amber-400", ring: "border-amber-500/40" },
  up: { icon: TrendingUp, tone: "text-emerald-400", ring: "border-emerald-500/40" },
  stable: { icon: Minus, tone: "text-slate-300", ring: "border-slate-500/30" },
};
const CONF = { high: ["emerald", "High confidence"], medium: ["amber", "Medium confidence"], low: ["slate", "Low confidence"] };

/**
 * "What to expect": per-category outlook cards, the months expected to change most,
 * and a year-by-year table of expected values (central + plausible range) to the horizon.
 */
export default function FutureOutlook({ a, horizon, full, unit }) {
  const [year, setYear] = useState(horizon);
  const years = a.expectations.map((r) => r.year);
  const pickYears = [...new Set([years[0], 2030, 2035, horizon].filter((y) => years.includes(y)))];
  const cycle = a.projectedCycle(year);
  const monthChanges = a.monthly
    .map((m, i) => ({ name: m.name, recent: m.recent, next: cycle[i].central, pct: m.recent > 0 && cycle[i].central !== null ? (100 * (cycle[i].central - m.recent)) / m.recent : 0 }))
    .filter((m) => m.recent > 0 && m.recent >= 0.05 * Math.max(...a.monthly.map((x) => x.recent || 0)))
    .sort((p, q) => Math.abs(q.pct) - Math.abs(p.pct))
    .slice(0, 4);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <CalendarRange size={16} className="text-violet-400" />
        <span className="text-sm font-semibold">What to expect by</span>
        <div className="flex gap-1">
          {pickYears.map((y) => (
            <button key={y} onClick={() => setYear(y)}
              className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors ${y === year ? "bg-brand-grad text-white" : "glass hover:bg-[var(--glass-hover)]"}`}>{y}</button>
          ))}
        </div>
      </div>

      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
        {a.metrics.map((m) => {
          const o = outlookFor(m, year);
          const d = DIR[o.dir];
          const [tone, conf] = CONF[o.confidence];
          return (
            <div key={m.id} className={`glass rounded-2xl border-l-4 p-4 ${d.ring}`}>
              <div className="flex items-start justify-between gap-2 text-xs text-muted">{m.label}<d.icon size={16} className={d.tone} /></div>
              <div className="mt-1.5 font-display text-2xl font-bold tabular-nums">{full(o.e.central)} <span className="text-xs font-normal text-faint">{unit}</span></div>
              <div className={`text-sm font-semibold ${d.tone}`}>{signed(o.change)}% vs {m.baseYears[0]}–{m.baseYears[1]}</div>
              <p className="mt-2 text-xs leading-relaxed text-muted">
                Expected to <b className="text-[var(--text)]">{o.verb}</b> by {year}. Trend scenarios: {full(o.e.lower)}–{full(o.e.upper)} {unit} ({signed(o.lowPct)}% to {signed(o.highPct)}%).
                In any single year it could be {full(o.e.rangeLo)}–{full(o.e.rangeHi)} {unit} because of natural variability.
              </p>
              <div className="mt-2"><GlassBadge tone={tone}>{conf}</GlassBadge></div>
            </div>
          );
        })}
      </div>

      {monthChanges.length > 0 && (
        <div className="glass rounded-2xl p-4 text-sm">
          <div className="mb-2 text-xs font-semibold text-muted">Months expected to change most by {year} (vs {a.recentYears[0]}–{a.recentYears.at(-1)} average)</div>
          <div className="flex flex-wrap gap-2">
            {monthChanges.map((m) => (
              <span key={m.name} className={`rounded-lg px-2.5 py-1 text-xs font-semibold ${m.pct < 0 ? "bg-orange-500/15 text-orange-300" : "bg-sky-500/15 text-sky-300"}`}>
                {m.name}: {full(m.recent)} → {full(m.next)} {unit} ({signed(m.pct)}%)
              </span>
            ))}
          </div>
        </div>
      )}

      <div className="overflow-x-auto">
        <table className="w-full min-w-[640px] text-sm">
          <thead className="text-left text-xs text-muted">
            <tr>
              <th className="py-2 pr-3 font-medium">Year</th>
              {a.metrics.map((m) => <th key={m.id} className="py-2 pr-3 font-medium">{m.label}</th>)}
            </tr>
          </thead>
          <tbody>
            {a.expectations.map((r) => (
              <tr key={r.year} onClick={() => pickYears.includes(r.year) && setYear(r.year)}
                className={`border-t border-[var(--glass-border)] ${r.year === year ? "bg-[var(--glass-hover)]" : ""}`}>
                <td className="py-2 pr-3 font-semibold tabular-nums">{r.year}</td>
                {a.metrics.map((m) => {
                  const v = r.values[m.id];
                  const pct = m.pct(v.central);
                  return (
                    <td key={m.id} className="py-2 pr-3 tabular-nums">
                      {full(v.central)} <span className={`text-xs ${pct < -2 ? "text-amber-400" : pct > 2 ? "text-emerald-400" : "text-faint"}`}>({signed(pct)}%)</span>
                      <div className="text-[11px] text-faint">{full(v.lower)}–{full(v.upper)}</div>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
        <p className="mt-2 text-xs text-faint">Each cell: central expectation (% vs baseline) and, below it, the lower–upper trend scenarios in {unit}.</p>
      </div>
    </div>
  );
}
