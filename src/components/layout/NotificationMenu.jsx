import { useDispatch, useSelector } from "react-redux";
import { Link } from "react-router-dom";
import { Bell, CircleCheck } from "lucide-react";
import { ALERT_META, timeAgo } from "../../utils/alerts";
import { GlassDropdown, IconButton } from "../ui/Glass";
import { markAlertsRead } from "../../store/slices/uiSlice";

export default function NotificationMenu() {
  const dispatch = useDispatch();
  const alerts = useSelector((s) => s.ui.alerts);
  const unread = useSelector((s) => s.ui.unreadAlerts);
  return (
    <GlassDropdown
      width="w-80"
      onOpenChange={(o) => o && dispatch(markAlertsRead())}
      trigger={({ toggle, open }) => <IconButton icon={Bell} label="Notifications" active={open} badge={unread} onClick={toggle} />}
    >
      {({ close }) => (
        <div>
          <div className="flex items-center justify-between border-b border-glass px-4 py-3">
            <span className="text-sm font-semibold">Notifications</span>
            <Link to="/alerts" onClick={close} className="text-xs font-medium text-cyan-400 hover:underline">View all</Link>
          </div>
          {alerts.length === 0 ? (
            <div className="px-4 py-8 text-center">
              <CircleCheck className="mx-auto mb-2 text-emerald-400" size={22} />
              <p className="text-sm font-medium">All systems normal</p>
              <p className="text-xs text-muted">Alerts about data sources appear here.</p>
            </div>
          ) : (
            <ul className="scroll-thin max-h-80 overflow-y-auto p-1.5">
              {alerts.slice(0, 8).map((a) => {
                const M = ALERT_META[a.type] || ALERT_META.info;
                return (
                  <li key={a.id} className="flex gap-3 rounded-xl px-2.5 py-2 hover-glass">
                    <M.icon size={16} style={{ color: M.color }} className="mt-0.5 shrink-0" />
                    <div className="min-w-0">
                      <div className="text-sm font-medium">{a.title}</div>
                      <div className="text-xs text-muted">{a.message}</div>
                      <div className="mt-0.5 text-[11px] text-faint">{timeAgo(a.time)}</div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}
    </GlassDropdown>
  );
}
