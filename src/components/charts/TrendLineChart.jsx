import { useMemo, useRef, useState } from "react";

/**
 * Monthly time series to the horizon: observed values, 12-month mean, and a month-by-month
 * trend projection (central line + scenario envelope). Single y-axis, hover crosshair + tooltip.
 */
export default function TrendLineChart({ series, rolling, projection, projectionMean, horizon, unit, fmt, label, color = "#22d3ee" }) {
  const [hover, setHover] = useState(null);
  const ref = useRef(null);
  const W = 880, H = 300, pad = { l: 64, r: 18, t: 18, b: 30 };
  const t0 = Math.floor(series[0].t), t1 = horizon + 1, tNow = series.at(-1).t;
  const yMax = useMemo(() => Math.max(...series.map((p) => p.y), ...projection.map((p) => p.vhi ?? p.hi)) * 1.06, [series, projection]);
  const sx = (t) => pad.l + ((t - t0) / (t1 - t0)) * (W - pad.l - pad.r);
  const sy = (y) => H - pad.b - (Math.max(0, y) / yMax) * (H - pad.t - pad.b);
  const path = (pts, key = "y") => pts.map((p, i) => `${i ? "L" : "M"}${sx(p.t).toFixed(1)},${sy(p[key]).toFixed(1)}`).join("");
  const band = `${projection.map((p, i) => `${i ? "L" : "M"}${sx(p.t)},${sy(p.hi)}`).join("")}${[...projection].reverse().map((p) => `L${sx(p.t)},${sy(p.lo)}`).join("")}Z`;
  const vband = projection[0]?.vhi === undefined ? "" : `${projection.map((p, i) => `${i ? "L" : "M"}${sx(p.t)},${sy(p.vhi)}`).join("")}${[...projection].reverse().map((p) => `L${sx(p.t)},${sy(p.vlo)}`).join("")}Z`;
  // Each year's seasonal peak and minimum (observed, then projected) — makes the change in the extremes visible.
  const extremes = useMemo(() => {
    const by = {};
    const add = (t, y, kind) => { const yr = Math.floor(t); (by[yr] ||= { yr, kind, v: [] }).v.push(y); };
    series.forEach((p) => add(p.t, p.y, "obs"));
    projection.forEach((p) => add(p.t, p.y, "proj"));
    const rows = Object.values(by).filter((g) => g.v.length >= 10).map((g) => ({ t: g.yr + 0.5, kind: g.kind, max: Math.max(...g.v), min: Math.min(...g.v) }));
    // Projected months are averages, which flatten the extremes; shift the projected peak/minimum so they continue
    // from the average of the last five observed years (the trend in each month is kept).
    const obs = rows.filter((r) => r.kind === "obs").slice(-5), proj = rows.filter((r) => r.kind === "proj");
    if (obs.length && proj.length) {
      const avg = (a, k) => a.reduce((x, r) => x + r[k], 0) / a.length;
      const dMax = avg(obs, "max") - proj[0].max, dMin = avg(obs, "min") - proj[0].min;
      proj.forEach((r) => { r.max = Math.max(0, r.max + dMax); r.min = Math.max(0, r.min + dMin); });
    }
    return rows;
  }, [series, projection]);
  const extLine = (k, kind) => extremes.filter((e) => (kind === "obs" ? e.kind === "obs" : true) && (kind === "proj" ? e.t >= tNow - 1 : true)).map((e, i) => `${i ? "L" : "M"}${sx(e.t)},${sy(e[k])}`).join("");
  const step = t1 - t0 > 24 ? 4 : 2;
  const years = [];
  for (let y = Math.ceil(t0 / step) * step; y <= t1; y += step) years.push(y);

  const onMove = (e) => {
    const rect = ref.current.getBoundingClientRect();
    const t = t0 + ((((e.clientX - rect.left) / rect.width) * W - pad.l) / (W - pad.l - pad.r)) * (t1 - t0);
    const pool = t <= tNow ? series : projection;
    if (!pool.length) return;
    const p = pool.reduce((a, b) => (Math.abs(b.t - t) < Math.abs(a.t - t) ? b : a));
    const yr = Math.floor(p.t), mo = Math.min(12, Math.floor((p.t - yr) * 12) + 1);
    const mean12 = t > tNow && projectionMean?.length ? projectionMean.reduce((a, b) => (Math.abs(b.t - t) < Math.abs(a.t - t) ? b : a)).y : null;
    setHover({ ...p, mean12, label: p.date ? p.date.slice(0, 7) : `${yr}-${String(mo).padStart(2, "0")}`, kind: t <= tNow ? "Observed" : "Projected" });
  };

  return (
    <figure className="relative">
      <svg ref={ref} viewBox={`0 0 ${W} ${H}`} className="w-full touch-none" role="img" aria-label={label} onMouseMove={onMove} onMouseLeave={() => setHover(null)}>
        {Array.from({ length: 5 }, (_, i) => (yMax * i) / 4).map((v) => (
          <g key={v}>
            <line x1={pad.l} x2={W - pad.r} y1={sy(v)} y2={sy(v)} stroke="var(--border)" />
            <text x={pad.l - 8} y={sy(v) + 4} textAnchor="end" fontSize="11" fill="var(--text-faint)">{fmt(v)}</text>
          </g>
        ))}
        {years.map((y) => <text key={y} x={sx(y)} y={H - 9} textAnchor="middle" fontSize="11" fill="var(--text-faint)">{y}</text>)}
        <rect x={sx(tNow)} y={pad.t} width={sx(t1) - sx(tNow)} height={H - pad.t - pad.b} fill="var(--glass-hover)" opacity="0.45" />
        <line x1={sx(tNow)} x2={sx(tNow)} y1={pad.t} y2={H - pad.b} stroke="var(--border-strong)" strokeDasharray="3 3" />
        <text x={sx(tNow) + 6} y={pad.t + 11} fontSize="11" fill="var(--text-muted)">Projection →</text>
        {vband && <path d={vband} fill="#8b5cf6" opacity="0.1" />}
        <path d={band} fill="#8b5cf6" opacity="0.24" />
        <path d={path(series)} fill="none" stroke={color} strokeWidth="1" opacity="0.5" />
        {rolling?.length > 1 && <path d={path(rolling)} fill="none" stroke={color} strokeWidth="2.4" />}
        <path d={path(projection)} fill="none" stroke="#a78bfa" strokeWidth="1" opacity="0.4" />
        {["max", "min"].map((k) => (
          <g key={k}>
            <path d={extLine(k, "obs")} fill="none" stroke={k === "max" ? "#7dd3fc" : "#fdba74"} strokeWidth="1.8" />
            <path d={extLine(k, "proj")} fill="none" stroke={k === "max" ? "#7dd3fc" : "#fdba74"} strokeWidth="2.2" strokeDasharray="5 3" />
            {extremes.at(-1) && <text x={sx(extremes.at(-1).t) + 4} y={sy(extremes.at(-1)[k]) + (k === "max" ? -6 : 14)} fontSize="10" fontWeight="600" textAnchor="end" fill={k === "max" ? "#7dd3fc" : "#fdba74"}>{k === "max" ? "Peak" : "Minimum"} {fmt(extremes.at(-1)[k])}</text>}
          </g>
        ))}
        {projectionMean?.length > 1 && <path d={path([rolling?.at(-1) || series.at(-1), ...projectionMean])} fill="none" stroke="#c4b5fd" strokeWidth="2.8" strokeDasharray="7 4" />}
        {hover && (
          <g pointerEvents="none">
            <line x1={sx(hover.t)} x2={sx(hover.t)} y1={pad.t} y2={H - pad.b} stroke="var(--text-faint)" />
            <circle cx={sx(hover.t)} cy={sy(hover.y)} r="5" fill={hover.kind === "Observed" ? color : "#a78bfa"} stroke="var(--bg)" strokeWidth="2" />
          </g>
        )}
      </svg>
      {hover && (
        <div className="glass-strong pointer-events-none absolute top-2 rounded-lg px-3 py-2 text-xs" style={{ left: `${Math.min(76, Math.max(4, (sx(hover.t) / W) * 100))}%` }}>
          <div className="font-semibold">{hover.label} · {hover.kind}</div>
          <div>{fmt(hover.y)} {unit}</div>
          {hover.lo !== undefined && <div className="text-muted">Trend scenarios {fmt(hover.lo)}–{fmt(hover.hi)} {unit}</div>}
          {hover.vlo !== undefined && <div className="text-muted">Possible this month {fmt(hover.vlo)}–{fmt(hover.vhi)} {unit}</div>}
          {hover.mean12 !== null && hover.mean12 !== undefined && <div className="text-violet-300">12-month mean {fmt(hover.mean12)} {unit}</div>}
        </div>
      )}
      <figcaption className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-xs text-muted">
        <span className="flex items-center gap-1.5"><span className="h-0.5 w-4 opacity-50" style={{ background: color }} />Monthly (observed)</span>
        <span className="flex items-center gap-1.5"><span className="h-1 w-4 rounded" style={{ background: color }} />12-month mean</span>
        <span className="flex items-center gap-1.5"><span className="h-0.5 w-4 bg-violet-400/60" />Expected month (each month's own trend)</span>
        <span className="flex items-center gap-1.5"><span className="h-0.5 w-4 bg-sky-300" />Yearly peak</span>
        <span className="flex items-center gap-1.5"><span className="h-0.5 w-4 bg-orange-300" />Yearly minimum</span>
        <span className="flex items-center gap-1.5"><span className="w-4 border-t-[3px] border-dashed border-violet-300" />Projected 12-month mean</span>
        <span className="flex items-center gap-1.5"><span className="h-2.5 w-4 rounded-sm bg-violet-500/40" />Trend scenario range</span>
        <span className="flex items-center gap-1.5"><span className="h-2.5 w-4 rounded-sm bg-violet-500/15" />Natural year-to-year range (90%)</span>
      </figcaption>
    </figure>
  );
}
