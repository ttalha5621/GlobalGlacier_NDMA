/** Single-hue horizontal bar list (magnitude) with direct value labels and hover titles. */
export default function BarList({ rows, max, label }) {
  const top = max ?? Math.max(1, ...rows.map((r) => r.value));
  return (
    <ul className="space-y-2.5" aria-label={label}>
      {rows.map((r) => (
        <li key={r.label} title={`${r.label}: ${r.value}`} className="group">
          <div className="mb-1 flex items-center justify-between text-xs">
            <span className="text-muted">{r.label}</span>
            <span className="font-semibold tabular-nums">{r.value}</span>
          </div>
          <div className="h-2 rounded-full bg-[var(--glass-hover)]">
            <div className="h-2 rounded-full bg-brand-grad transition-all duration-700 group-hover:brightness-125" style={{ width: `${(r.value / top) * 100}%` }} />
          </div>
        </li>
      ))}
    </ul>
  );
}
