import { motion } from "framer-motion";
import AnimatedCounter from "../ui/AnimatedCounter";

export default function KpiCard({ label, value, display, icon: Icon, gradient, hint, index = 0 }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.04 * index, duration: 0.35 }}
      whileHover={{ y: -2 }}
      className="glass relative overflow-hidden rounded-2xl p-4"
    >
      <div className="pointer-events-none absolute -end-6 -top-6 size-24 rounded-full opacity-25 blur-2xl" style={{ background: gradient }} />
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-muted">{label}</span>
        <span className="grid size-8 place-items-center rounded-lg text-white" style={{ background: gradient }}><Icon size={16} /></span>
      </div>
      <div className="mt-3 font-display text-3xl font-bold tracking-tight">
        {display ?? <AnimatedCounter value={value} />}
      </div>
      {hint && <div className="mt-1 text-xs text-faint">{hint}</div>}
    </motion.div>
  );
}
