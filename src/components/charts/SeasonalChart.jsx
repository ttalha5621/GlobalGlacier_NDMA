import { useState } from "react";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** Seasonal cycle: early years vs recent years vs projected (central + scenario band) for a future year. */
export default function SeasonalChart({ early, recent, projected, earlyLabel, recentLabel, projectedLabel, unit, fmt, label }) {
  const [hover, setHover] = useState(null);
  const W = 460, H = 240, pad = { l: 56, r: 12, t: 14, b: 26 };
  const vals = [...early, ...recent, ...projected.map((p) => p.upper)].filter((v) => v !== null && v !== undefined);
  const yMax = Math.max(...vals) * 1.08 || 1;
  const sx = (i) => pad.l + (i / 11) * (W - pad.l - pad.r);
  const sy = (y) => H - pad.b - (Math.max(0, y) / yMax) * (H - pad.t - pad.b);
  const path = (arr) => arr.map((v, i) => (v === null || v === undefined ? "" : `${i && arr[i - 1] !== null && arr[i - 1] !== undefined ? "L" : "M"}${sx(i)},${sy(v)}`)).join("");
  const band = `${projected.map((p, i) => `${i ? "L" : "M"}${sx(i)},${sy(p.upper ?? 0)}`).join("")}${[...projected].reverse().map((p, j) => `L${sx(11 - j)},${sy(p.lower ?? 0)}`).join("")}Z`;
  const pct = (a, b) => (a && b !== null ? `${(100 * (b - a) / a).toFixed(0)}%` : "—");
  return (
    <figure className="relative">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label={label} onMouseLeave={() => setHover(null)}>
        {Array.from({ length: 4 }, (_, i) => (yMax * i) / 3).map((v) => (
          <g key={v}>
            <line x1={pad.l} x2={W - pad.r} y1={sy(v)} y2={sy(v)} stroke="var(--border)" />
            <text x={pad.l - 6} y={sy(v) + 4} textAnchor="end" fontSize="10.5" fill="var(--text-faint)">{fmt(v)}</text>
          </g>
        ))}
        <path d={band} fill="#8b5cf6" opacity="0.18" />
        <path d={path(early)} fill="none" stroke="#94a3b8" strokeWidth="2" strokeDasharray="5 4" />
        <path d={path(recent)} fill="none" stroke="#22d3ee" strokeWidth="2.4" />
        <path d={path(projected.map((p) => p.central))} fill="none" stroke="#a78bfa" strokeWidth="2.4" />
        {MONTHS.map((m, i) => (
          <g key={m} onMouseEnter={() => setHover(i)}>
            <rect x={sx(i) - 16} y={pad.t} width="32" height={H - pad.t - pad.b} fill="transparent" />
            <text x={sx(i)} y={H - 8} textAnchor="middle" fontSize="10.5" fill={hover === i ? "var(--text)" : "var(--text-faint)"}>{m[0]}</text>
          </g>
        ))}
        {hover !== null && <line x1={sx(hover)} x2={sx(hover)} y1={pad.t} y2={H - pad.b} stroke="var(--text-faint)" pointerEvents="none" />}
      </svg>
      {hover !== null && (
        <div className="glass-strong pointer-events-none absolute top-1 rounded-lg px-3 py-2 text-xs" style={{ left: `${Math.min(58, Math.max(4, (sx(hover) / W) * 100))}%` }}>
          <div className="font-semibold">{MONTHS[hover]}</div>
          <div className="text-muted">{earlyLabel}: {early[hover] == null ? "—" : `${fmt(early[hover])} ${unit}`}</div>
          <div>{recentLabel}: {recent[hover] == null ? "—" : `${fmt(recent[hover])} ${unit}`} ({pct(early[hover], recent[hover])})</div>
          <div className="text-violet-300">{projectedLabel}: {projected[hover].central == null ? "—" : `${fmt(projected[hover].central)} ${unit}`} ({pct(recent[hover], projected[hover].central)} vs now)</div>
        </div>
      )}
      <figcaption className="mt-2 flex flex-wrap gap-x-4 text-xs text-muted">
        <span className="flex items-center gap-1.5"><span className="w-4 border-t-2 border-dashed border-slate-400" />{earlyLabel}</span>
        <span className="flex items-center gap-1.5"><span className="h-0.5 w-4 bg-cyan-400" />{recentLabel}</span>
        <span className="flex items-center gap-1.5"><span className="h-0.5 w-4 bg-violet-400" />{projectedLabel} (central)</span>
        <span className="flex items-center gap-1.5"><span className="h-2.5 w-4 rounded-sm bg-violet-500/30" />Scenario range</span>
      </figcaption>
    </figure>
  );
}
