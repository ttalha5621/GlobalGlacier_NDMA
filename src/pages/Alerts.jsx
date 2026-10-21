import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Link } from "react-router-dom";
import { Bell, Trash2, CircleCheck, TriangleAlert, ArrowRight } from "lucide-react";
import PageShell from "../components/layout/PageShell";
import { GlassCard, GlassButton, GlassTabs } from "../components/ui/Glass";
import { ALERT_META } from "../utils/alerts";
import { clearAlerts, markAlertsRead } from "../store/slices/uiSlice";

export default function Alerts() {
  const dispatch = useDispatch();
  const alerts = useSelector((s) => s.ui.alerts);
  const [filter, setFilter] = useState("all");
  useEffect(() => { dispatch(markAlertsRead()); }, [dispatch, alerts.length]);
  const shown = filter === "all" ? alerts : alerts.filter((a) => a.type === filter);
  return (
    <PageShell title="Alerts" subtitle="System and data-source alerts for this session." icon={Bell}
      actions={<GlassButton icon={Trash2} disabled={!alerts.length} onClick={() => dispatch(clearAlerts())}>Clear all</GlassButton>}>
      <GlassCard className="mb-4 flex flex-wrap items-center gap-4 p-4">
        <span className="grid size-10 place-items-center rounded-xl bg-warm-grad text-white"><TriangleAlert size={18} /></span>
        <div className="min-w-0 flex-1">
          <div className="font-semibold">GLOF Hazard Watch</div>
          <div className="text-sm text-muted">Review glacial lakes with outburst-flood potential alongside glaciers and rivers.</div>
        </div>
        <Link to="/map/glof"><GlassButton variant="danger">Open GLOF map <ArrowRight size={15} /></GlassButton></Link>
      </GlassCard>
      <GlassTabs className="mb-4" value={filter} onChange={setFilter}
        tabs={[{ value: "all", label: `All (${alerts.length})` }, { value: "error", label: "Errors" }, { value: "warning", label: "Warnings" }, { value: "info", label: "Info" }]} />
      {shown.length === 0 ? (
        <GlassCard className="grid place-items-center px-6 py-14 text-center">
          <CircleCheck size={28} className="mb-2 text-emerald-400" />
          <p className="font-semibold">{alerts.length ? "Nothing in this filter" : "No alerts"}</p>
          <p className="mt-1 text-sm text-muted">Layer and connection problems will be listed here as they happen.</p>
        </GlassCard>
      ) : (
        <ul className="space-y-2">
          {shown.map((a) => {
            const M = ALERT_META[a.type] || ALERT_META.info;
            return (
              <li key={a.id} className="glass flex gap-3 rounded-2xl p-4">
                <span className="w-1 shrink-0 rounded-full" style={{ background: M.color }} />
                <M.icon size={18} style={{ color: M.color }} className="mt-0.5 shrink-0" />
                <div className="min-w-0 flex-1">
                  <div className="font-medium">{a.title}</div>
                  <div className="text-sm text-muted">{a.message}</div>
                </div>
                <time className="shrink-0 text-xs text-faint">{new Date(a.time).toLocaleTimeString()}</time>
              </li>
            );
          })}
        </ul>
      )}
    </PageShell>
  );
}
