import { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { motion, AnimatePresence } from "framer-motion";
import { X } from "lucide-react";
import { dismissToast } from "../../store/slices/uiSlice";
import { ALERT_META } from "../../utils/alerts";

function Toast({ t }) {
  const dispatch = useDispatch();
  const M = ALERT_META[t.type] || ALERT_META.info;
  useEffect(() => {
    const id = setTimeout(() => dispatch(dismissToast(t.id)), t.type === "error" ? 8000 : 5000);
    return () => clearTimeout(id);
  }, [t.id, t.type, dispatch]);
  return (
    <motion.li layout initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 40 }}
      className="glass-strong pointer-events-auto flex w-80 max-w-[calc(100vw-2rem)] gap-3 overflow-hidden rounded-2xl p-3.5"
      role={t.type === "error" ? "alert" : "status"}>
      <span className="w-1 shrink-0 rounded-full" style={{ background: M.color }} />
      <M.icon size={18} style={{ color: M.color }} className="mt-0.5 shrink-0" />
      <div className="min-w-0 flex-1">
        <div className="text-sm font-semibold">{t.title}</div>
        {t.message && <div className="mt-0.5 text-xs text-muted">{t.message}</div>}
      </div>
      <button type="button" aria-label="Dismiss" onClick={() => dispatch(dismissToast(t.id))} className="self-start rounded-md p-0.5 text-faint hover:text-[var(--text)]"><X size={15} /></button>
    </motion.li>
  );
}

export default function Toasts() {
  const toasts = useSelector((s) => s.ui.toasts);
  return (
    <ol className="pointer-events-none fixed bottom-12 end-4 z-[90] flex flex-col items-end gap-2" aria-live="polite">
      <AnimatePresence>{toasts.map((t) => <Toast key={t.id} t={t} />)}</AnimatePresence>
    </ol>
  );
}
