/** Month-by-month trend (%/decade) as a diverging strip: orange = declining, blue = increasing; ● = statistically significant. */
export default function MonthlyTrendStrip({ monthly }) {
  const max = Math.max(10, ...monthly.map((m) => Math.abs(m.pctPerDecade)));
  const colour = (v) => {
    const a = Math.min(1, Math.abs(v) / max);
    return v < 0 ? `rgba(249,115,22,${0.15 + 0.75 * a})` : `rgba(56,189,248,${0.15 + 0.75 * a})`;
  };
  return (
    <div>
      <div className="grid grid-cols-6 gap-1.5 sm:grid-cols-12" role="list" aria-label="Trend by calendar month">
        {monthly.map((m) => (
          <div key={m.name} role="listitem" title={`${m.name}: ${m.pctPerDecade >= 0 ? "+" : ""}${m.pctPerDecade.toFixed(1)}%/decade · Mann–Kendall p = ${m.mk.p.toFixed(2)}`}
            className="rounded-lg px-1 py-2 text-center" style={{ background: colour(m.pctPerDecade) }}>
            <div className="text-[11px] font-semibold">{m.name}</div>
            <div className="text-[12px] font-bold tabular-nums">{Math.round(m.pctPerDecade) === 0 ? "0" : `${m.pctPerDecade > 0 ? "+" : ""}${m.pctPerDecade.toFixed(0)}`}%</div>
            <div className="h-3 text-[10px]">{m.mk.significant ? "●" : ""}</div>
          </div>
        ))}
      </div>
      <div className="mt-2 flex flex-wrap gap-x-5 text-xs text-muted">
        <span className="flex items-center gap-1.5"><span className="h-2.5 w-4 rounded-sm bg-orange-500/70" />Declining</span>
        <span className="flex items-center gap-1.5"><span className="h-2.5 w-4 rounded-sm bg-sky-400/70" />Increasing</span>
        <span>● statistically significant (Mann–Kendall p &lt; 0.05)</span>
        <span>Values: Sen's slope, % of that month's average per decade</span>
      </div>
    </div>
  );
}
