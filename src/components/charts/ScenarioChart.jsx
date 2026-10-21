import { useState } from "react";

const SCEN = [
  { key: "upper", label: "Upper", color: "#34d399" },
  { key: "central", label: "Central", color: "#a78bfa" },
  { key: "lower", label: "Lower", color: "#fb923c" },
];

/**
 * Observed yearly values + three trend scenarios (Sen's slope and its 90% bounds) fanning out to the horizon.
 * The fan shows how sure we are about the direction of change.
 */
export default function ScenarioChart({ metric, horizon, unit, fmt, label, color = "#38bdf8" }) {
  const [hover, setHover] = useState(null);
  const pts = metric.points;
  const W = 880, H = 290, pad = { l: 64, r: 74, t: 18, b: 30 };
  const x0 = pts[0].x, x1 = horizon;
  const future = [];
  for (let x = metric.xLast; x <= horizon; x++) future.push(metric.at(x));
  const yMax = Math.max(...pts.map((p) => p.y), ...future.map((f) => f.rangeHi ?? f.upper), metric.baseline) * 1.08;
  const sx = (x) => pad.l + ((x - x0) / (x1 - x0)) * (W - pad.l - pad.r);
  const sy = (y) => H - pad.b - (Math.max(0, y) / yMax) * (H - pad.t - pad.b);
  const fan = `${future.map((f, i) => `${i ? "L" : "M"}${sx(f.x)},${sy(f.upper)}`).join("")}${[...future].reverse().map((f) => `L${sx(f.x)},${sy(f.lower)}`).join("")}Z`;
  const nat = future[0]?.rangeHi === undefined ? "" : `${future.map((f, i) => `${i ? "L" : "M"}${sx(f.x)},${sy(f.rangeHi)}`).join("")}${[...future].reverse().map((f) => `L${sx(f.x)},${sy(f.rangeLo)}`).join("")}Z`;
  const step = x1 - x0 > 24 ? 4 : 2;
  const years = [];
  for (let y = Math.ceil(x0 / step) * step; y <= x1; y += step) years.push(y);
  const end = metric.at(horizon);
  // Keep end labels from overlapping.
  const labelsY = SCEN.map((s) => ({ ...s, y: sy(end[s.key]) })).sort((a, b) => a.y - b.y);
  for (let i = 1; i < labelsY.length; i++) if (labelsY[i].y - labelsY[i - 1].y < 14) labelsY[i].y = labelsY[i - 1].y + 14;

  return (
    <figure className="relative">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label={label} onMouseLeave={() => setHover(null)}>
        {Array.from({ length: 5 }, (_, i) => (yMax * i) / 4).map((v) => (
          <g key={v}>
            <line x1={pad.l} x2={W - pad.r} y1={sy(v)} y2={sy(v)} stroke="var(--border)" />
            <text x={pad.l - 8} y={sy(v) + 4} textAnchor="end" fontSize="11" fill="var(--text-faint)">{fmt(v)}</text>
          </g>
        ))}
        {years.map((y) => <text key={y} x={sx(y)} y={H - 9} textAnchor="middle" fontSize="11" fill="var(--text-faint)">{y}</text>)}
        <line x1={pad.l} x2={W - pad.r} y1={sy(metric.baseline)} y2={sy(metric.baseline)} stroke="#fbbf24" strokeDasharray="2 4" opacity="0.8" />
        <text x={pad.l + 4} y={sy(metric.baseline) - 4} fontSize="10" fill="#fbbf24">Baseline {metric.baseYears[0]}–{metric.baseYears[1]}</text>
        <rect x={sx(metric.xLast)} y={pad.t} width={sx(x1) - sx(metric.xLast)} height={H - pad.t - pad.b} fill="var(--glass-hover)" opacity="0.45" />
        {nat && <path d={nat} fill="#8b5cf6" opacity="0.08" />}
        <path d={fan} fill="#8b5cf6" opacity="0.2" />
        {/* observed */}
        <path d={pts.map((p, i) => `${i ? "L" : "M"}${sx(p.x)},${sy(p.y)}`).join("")} fill="none" stroke={color} strokeWidth="2" />
        <line x1={sx(x0)} y1={sy(metric.anchor - metric.ci.slope * (metric.xLast - x0))} x2={sx(metric.xLast)} y2={sy(metric.anchor)} stroke="#f472b6" strokeWidth="1.6" strokeDasharray="6 4" />
        {SCEN.map((s) => (
          <path key={s.key} d={`M${sx(metric.xLast)},${sy(metric.anchor)}${future.slice(1).map((f) => `L${sx(f.x)},${sy(f[s.key])}`).join("")}`} fill="none" stroke={s.color} strokeWidth={s.key === "central" ? 2.6 : 1.8} strokeDasharray={s.key === "central" ? "0" : "5 4"} />
        ))}
        {labelsY.map((s) => <text key={s.key} x={sx(horizon) + 6} y={s.y + 4} fontSize="11" fontWeight="600" fill={s.color}>{s.label}</text>)}
        {pts.map((p) => (
          <g key={p.x} onMouseEnter={() => setHover({ x: p.x, obs: p.y })}>
            <circle cx={sx(p.x)} cy={sy(p.y)} r="11" fill="transparent" />
            <circle cx={sx(p.x)} cy={sy(p.y)} r={hover?.x === p.x ? 5 : 3.5} fill={color} stroke="var(--bg)" strokeWidth="1.5" />
          </g>
        ))}
        {future.slice(1).map((f) => (
          <rect key={f.x} x={sx(f.x) - (sx(1) - sx(0)) / 2} y={pad.t} width={sx(1) - sx(0)} height={H - pad.t - pad.b} fill="transparent" onMouseEnter={() => setHover({ x: f.x, f })} />
        ))}
        {hover && <line x1={sx(hover.x)} x2={sx(hover.x)} y1={pad.t} y2={H - pad.b} stroke="var(--text-faint)" pointerEvents="none" />}
      </svg>
      {hover && (
        <div className="glass-strong pointer-events-none absolute top-2 rounded-lg px-3 py-2 text-xs" style={{ left: `${Math.min(74, Math.max(4, (sx(hover.x) / W) * 100))}%` }}>
          <div className="font-semibold">{hover.x} · {hover.f ? "Scenarios" : "Observed"}</div>
          {hover.f ? SCEN.map((s) => (
            <div key={s.key} className="flex justify-between gap-4"><span style={{ color: s.color }}>{s.label}</span><span>{fmt(hover.f[s.key])} {unit} ({metric.pct(hover.f[s.key]) >= 0 ? "+" : ""}{metric.pct(hover.f[s.key]).toFixed(0)}%)</span></div>
          )).concat(hover.f.rangeHi !== undefined ? [<div key="nat" className="mt-1 text-muted">A single year could be {fmt(hover.f.rangeLo)}–{fmt(hover.f.rangeHi)} {unit}</div>] : []) : <div>{fmt(hover.obs)} {unit} ({metric.pct(hover.obs) >= 0 ? "+" : ""}{metric.pct(hover.obs).toFixed(0)}% vs baseline)</div>}
        </div>
      )}
      <figcaption className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-xs text-muted">
        <span className="flex items-center gap-1.5"><span className="h-0.5 w-4" style={{ background: color }} />Observed</span>
        <span className="flex items-center gap-1.5"><span className="w-4 border-t-2 border-dashed border-pink-400" />Fitted trend</span>
        {SCEN.map((s) => <span key={s.key} className="flex items-center gap-1.5"><span className="h-0.5 w-4" style={{ background: s.color }} />{s.label} scenario</span>)}
        <span className="flex items-center gap-1.5"><span className="h-2.5 w-4 rounded-sm bg-violet-500/15" />Natural year-to-year range (90%)</span>
        <span className="flex items-center gap-1.5"><span className="w-4 border-t-2 border-dotted border-amber-400" />Baseline</span>
      </figcaption>
    </figure>
  );
}
