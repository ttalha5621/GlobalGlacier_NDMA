import { NavLink, useLocation, useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { motion, AnimatePresence } from "framer-motion";
import { PanelLeftClose, PanelLeftOpen, X } from "lucide-react";
import { NAV_SECTIONS } from "./navConfig";
import Icon from "../ui/Icon";
import { IconButton, GlassTooltip } from "../ui/Glass";
import { cx } from "../../utils/cx";
import { toggleSidebar, setMobileNav, setMapPanel } from "../../store/slices/uiSlice";

function NavItem({ item, collapsed, onNavigate }) {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const panel = useSelector((s) => s.ui.mapPanel);
  const unread = useSelector((s) => s.ui.unreadAlerts);
  const badge = item.badge === "alerts" && unread ? unread : 0;
  const base = "group relative flex items-center gap-3 rounded-xl text-sm font-medium transition";
  const pad = collapsed ? "size-11 justify-center" : cx("h-10 px-3", item.sub && "ms-4 h-9 text-[13px]");

  const content = (isActive) => (
    <>
      {isActive && <motion.span layoutId="nav-active" className="absolute inset-0 rounded-xl bg-brand-grad opacity-90 shadow-lg shadow-cyan-500/20" transition={{ type: "spring", stiffness: 500, damping: 40 }} />}
      <span className="relative grid place-items-center" style={!isActive && item.color ? { color: item.color } : undefined}>
        <Icon name={item.icon} size={item.sub ? 15 : 18} />
      </span>
      {!collapsed && <span className="relative truncate">{item.label}</span>}
      {badge > 0 && (
        <span className={cx("relative grid min-w-5 place-items-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white", collapsed ? "absolute end-1 top-1 min-w-4" : "ms-auto")}>{badge > 9 ? "9+" : badge}</span>
      )}
    </>
  );

  let node;
  if (item.panel) {
    const isActive = pathname.startsWith("/map") && panel === item.panel;
    node = (
      <button type="button" className={cx(base, pad, isActive ? "text-white" : "text-muted hover-glass hover:text-[var(--text)]")}
        onClick={() => {
          if (!pathname.startsWith("/map")) navigate("/map/explorer");
          if (panel !== item.panel) dispatch(setMapPanel(item.panel));
          onNavigate?.();
        }}>
        {content(isActive)}
      </button>
    );
  } else {
    node = (
      <NavLink to={item.to} end={item.end} onClick={onNavigate}
        className={({ isActive }) => cx(base, pad, isActive ? "text-white" : "text-muted hover-glass hover:text-[var(--text)]")}>
        {({ isActive }) => content(isActive)}
      </NavLink>
    );
  }
  return <li>{collapsed ? <GlassTooltip label={item.label} side="right">{node}</GlassTooltip> : node}</li>;
}

function NavBody({ collapsed, onNavigate }) {
  return (
    <nav aria-label="Main navigation" className="scroll-thin flex-1 overflow-y-auto overflow-x-hidden px-3 py-3">
      {NAV_SECTIONS.map((sec) => {
        const items = collapsed ? sec.items.filter((i) => !i.sub) : sec.items;
        return (
          <div key={sec.label} className="mb-4">
            {collapsed ? <div className="mx-auto mb-2 h-px w-6 bg-[var(--border)]" /> : (
              <div className="mb-1.5 px-3 text-[10.5px] font-semibold uppercase tracking-[0.14em] text-faint">{sec.label}</div>
            )}
            <ul className={cx("space-y-0.5", collapsed && "flex flex-col items-center")}>
              {items.map((it) => <NavItem key={it.label} item={it} collapsed={collapsed} onNavigate={onNavigate} />)}
            </ul>
          </div>
        );
      })}
    </nav>
  );
}

export default function Sidebar() {
  const dispatch = useDispatch();
  const collapsed = useSelector((s) => s.ui.sidebarCollapsed);
  const mobileOpen = useSelector((s) => s.ui.mobileNavOpen);
  return (
    <>
      {/* Desktop / tablet */}
      <motion.aside
        animate={{ width: collapsed ? 76 : 264 }}
        transition={{ type: "spring", stiffness: 320, damping: 34 }}
        className="glass relative z-20 hidden shrink-0 flex-col rounded-none border-y-0 border-s-0 lg:flex"
      >
        <NavBody collapsed={collapsed} />
        <div className={cx("border-t border-glass p-3", collapsed && "flex justify-center")}>
          <IconButton icon={collapsed ? PanelLeftOpen : PanelLeftClose} label={collapsed ? "Expand sidebar" : "Collapse sidebar"} tooltipSide="right" onClick={() => dispatch(toggleSidebar())} />
        </div>
      </motion.aside>

      {/* Mobile drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <>
            <motion.div className="fixed inset-0 z-40 bg-black/50 lg:hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => dispatch(setMobileNav(false))} />
            <motion.aside
              initial={{ x: "-100%" }} animate={{ x: 0 }} exit={{ x: "-100%" }} transition={{ type: "spring", stiffness: 340, damping: 36 }}
              className="glass-strong fixed inset-y-0 start-0 z-50 flex w-[86vw] max-w-80 flex-col lg:hidden" aria-label="Navigation drawer"
            >
              <div className="flex items-center justify-between border-b border-glass px-4 py-3">
                <span className="font-display font-semibold">Navigation</span>
                <IconButton icon={X} label="Close navigation" onClick={() => dispatch(setMobileNav(false))} />
              </div>
              <NavBody collapsed={false} onNavigate={() => dispatch(setMobileNav(false))} />
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
