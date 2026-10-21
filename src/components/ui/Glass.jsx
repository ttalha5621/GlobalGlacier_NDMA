import { forwardRef, useEffect, useId, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, LoaderCircle } from "lucide-react";

import { cx } from "../../utils/cx";

export function GlassCard({ as: Tag = "div", className, children, ...rest }) {
  return <Tag className={cx("glass rounded-2xl", className)} {...rest}>{children}</Tag>;
}

export function GlassPanel({ title, icon: Icon, actions, onClose, className, children, bodyClassName }) {
  return (
    <section className={cx("glass-strong flex flex-col overflow-hidden rounded-2xl", className)} aria-label={typeof title === "string" ? title : undefined}>
      {(title || onClose) && (
        <header className="flex items-center gap-2 border-b border-glass px-4 py-3">
          {Icon && <span className="grid size-7 place-items-center rounded-lg bg-brand-grad text-white"><Icon size={15} /></span>}
          <h2 className="font-display text-sm font-semibold tracking-wide">{title}</h2>
          <div className="ms-auto flex items-center gap-1">
            {actions}
            {onClose && <IconButton label="Close panel" icon={X} onClick={onClose} size="sm" />}
          </div>
        </header>
      )}
      <div className={cx("scroll-thin min-h-0 flex-1 overflow-y-auto", bodyClassName ?? "p-4")}>{children}</div>
    </section>
  );
}

const variants = {
  primary: "bg-brand-grad text-white shadow-lg shadow-cyan-500/20 hover:brightness-110",
  accent: "bg-accent-grad text-white shadow-lg shadow-violet-500/20 hover:brightness-110",
  ghost: "glass-soft text-main hover-glass",
  danger: "bg-warm-grad text-white hover:brightness-110",
};

export const GlassButton = forwardRef(function GlassButton({ variant = "ghost", icon: Icon, loading, className, children, ...rest }, ref) {
  return (
    <button
      ref={ref}
      type="button"
      className={cx("inline-flex min-h-9 items-center justify-center gap-2 rounded-xl px-3.5 text-sm font-medium transition disabled:cursor-not-allowed disabled:opacity-50", variants[variant], className)}
      disabled={loading || rest.disabled}
      {...rest}
    >
      {loading ? <LoaderCircle size={16} className="animate-spin" /> : Icon && <Icon size={16} />}
      {children}
    </button>
  );
});

/** Square icon button with a required accessible label and hover tooltip. */
export function IconButton({ icon: Icon, label, active, size = "md", className, tooltipSide = "bottom", badge, ...rest }) {
  const dim = size === "sm" ? "size-8" : size === "lg" ? "size-11" : "size-9";
  return (
    <GlassTooltip label={label} side={tooltipSide}>
      <button
        type="button"
        aria-label={label}
        aria-pressed={active ?? undefined}
        className={cx(
          "relative grid place-items-center rounded-xl transition",
          dim,
          active ? "bg-brand-grad text-white shadow-md shadow-cyan-500/25" : "text-muted hover-glass hover:text-[var(--text)]",
          className,
        )}
        {...rest}
      >
        <Icon size={size === "sm" ? 16 : 18} />
        {badge ? (
          <span className="absolute -end-0.5 -top-0.5 grid min-w-4 place-items-center rounded-full bg-red-500 px-1 text-[10px] font-bold leading-4 text-white">
            {badge > 9 ? "9+" : badge}
          </span>
        ) : null}
      </button>
    </GlassTooltip>
  );
}

export function GlassTooltip({ label, side = "bottom", children }) {
  const pos = { bottom: "top-full mt-2 left-1/2 -translate-x-1/2", top: "bottom-full mb-2 left-1/2 -translate-x-1/2", right: "left-full ms-2 top-1/2 -translate-y-1/2", left: "right-full me-2 top-1/2 -translate-y-1/2" }[side];
  return (
    <span className="group/tt relative inline-flex">
      {children}
      <span role="tooltip" className={cx("glass-strong pointer-events-none absolute z-50 hidden whitespace-nowrap rounded-lg px-2 py-1 text-xs font-medium group-hover/tt:block group-has-[:focus-visible]/tt:block", pos)}>
        {label}
      </span>
    </span>
  );
}

const badgeTones = {
  blue: "bg-blue-500/15 text-blue-400 light:text-blue-700",
  cyan: "bg-cyan-500/15 text-cyan-400 light:text-cyan-700",
  emerald: "bg-emerald-500/15 text-emerald-400 light:text-emerald-700",
  purple: "bg-violet-500/15 text-violet-400 light:text-violet-700",
  amber: "bg-amber-500/15 text-amber-400 light:text-amber-700",
  red: "bg-red-500/15 text-red-400 light:text-red-700",
  slate: "bg-slate-500/15 text-slate-400 light:text-slate-600",
};
export function GlassBadge({ tone = "slate", children, className }) {
  return <span className={cx("inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold", badgeTones[tone], className)}>{children}</span>;
}

export function StatusDot({ color, pulse }) {
  return (
    <span className="relative inline-flex size-2.5">
      {pulse && <span className="absolute inline-flex size-full animate-ping rounded-full opacity-60" style={{ background: color }} />}
      <span className="relative inline-flex size-2.5 rounded-full" style={{ background: color }} />
    </span>
  );
}

export const GlassInput = forwardRef(function GlassInput({ label, icon: Icon, className, id, ...rest }, ref) {
  const autoId = useId();
  const inputId = id || autoId;
  return (
    <label htmlFor={inputId} className={cx("block", className)}>
      {label && <span className="mb-1.5 block text-xs font-medium text-muted">{label}</span>}
      <span className="glass-soft flex items-center gap-2 rounded-xl px-3 focus-within:border-cyan-400/60">
        {Icon && <Icon size={16} className="shrink-0 text-faint" />}
        <input ref={ref} id={inputId} className="h-10 w-full bg-transparent text-sm outline-none placeholder:text-[var(--text-faint)]" {...rest} />
      </span>
    </label>
  );
});

export function GlassTabs({ tabs, value, onChange, className }) {
  return (
    <div role="tablist" className={cx("glass-soft inline-flex rounded-xl p-1", className)}>
      {tabs.map((t) => (
        <button
          key={t.value}
          role="tab"
          type="button"
          aria-selected={value === t.value}
          onClick={() => onChange(t.value)}
          className={cx("rounded-lg px-3 py-1.5 text-xs font-semibold transition", value === t.value ? "bg-brand-grad text-white shadow" : "text-muted hover:text-[var(--text)]")}
        >
          {t.label}
        </button>
      ))}
    </div>
  );
}

/** Lightweight popover menu anchored to a trigger, closes on outside click / Escape. */
export function GlassDropdown({ trigger, children, align = "end", width = "w-72", open: controlled, onOpenChange }) {
  const [inner, setInner] = useState(false);
  const open = controlled ?? inner;
  const setOpen = (v) => { setInner(v); onOpenChange?.(v); };
  const ref = useRef(null);
  useEffect(() => {
    if (!open) return;
    const onDoc = (e) => { if (!ref.current?.contains(e.target)) { setInner(false); onOpenChange?.(false); } };
    const onKey = (e) => { if (e.key === "Escape") { setInner(false); onOpenChange?.(false); } };
    document.addEventListener("mousedown", onDoc);
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("mousedown", onDoc); document.removeEventListener("keydown", onKey); };
  }, [open, onOpenChange]);
  return (
    <div ref={ref} className="relative">
      {trigger({ open, toggle: () => setOpen(!open) })}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.98 }}
            transition={{ duration: 0.15 }}
            className={cx("glass-strong absolute top-full z-50 mt-2 overflow-hidden rounded-2xl", width, align === "end" ? "end-0" : "start-0")}
          >
            {children({ close: () => setOpen(false) })}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export function GlassModal({ open, onClose, title, children }) {
  const ref = useRef(null);
  useEffect(() => {
    if (!open) return;
    const prev = document.activeElement;
    ref.current?.focus();
    const onKey = (e) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("keydown", onKey); prev?.focus?.(); };
  }, [open, onClose]);
  return (
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-[100] grid place-items-center bg-black/50 p-4" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onMouseDown={onClose}>
          <motion.div
            ref={ref}
            tabIndex={-1}
            role="dialog"
            aria-modal="true"
            aria-label={title}
            className="glass-strong w-full max-w-lg rounded-2xl p-5 outline-none"
            initial={{ y: 16, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 16, opacity: 0 }}
            onMouseDown={(e) => e.stopPropagation()}
          >
            <div className="mb-3 flex items-center justify-between">
              <h2 className="font-display text-lg font-semibold">{title}</h2>
              <IconButton icon={X} label="Close" onClick={onClose} size="sm" />
            </div>
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function GlassLoader({ label = "Loading…" }) {
  return (
    <div role="status" className="flex items-center gap-3 text-sm text-muted">
      <span className="relative size-6">
        <span className="absolute inset-0 animate-spin rounded-full border-2 border-transparent border-t-cyan-400 border-r-blue-500" />
      </span>
      {label}
    </div>
  );
}

export function GlassSkeleton({ className }) {
  return <div aria-hidden="true" className={cx("animate-pulse rounded-xl bg-[var(--glass-hover)]", className)} />;
}

export function Toggle({ checked, onChange, label, id }) {
  return (
    <button
      id={id}
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={cx("relative h-6 w-11 shrink-0 rounded-full transition", checked ? "bg-brand-grad" : "bg-[var(--glass-hover)] ring-1 ring-[var(--border-strong)]")}
    >
      <span className={cx("absolute top-0.5 size-5 rounded-full bg-white shadow transition-all", checked ? "start-[22px]" : "start-0.5")} />
    </button>
  );
}
