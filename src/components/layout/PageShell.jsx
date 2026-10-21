import { motion } from "framer-motion";

/** Scrollable page that floats over the (still running) map. */
export default function PageShell({ title, subtitle, icon: Icon, actions, children, wide }) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
      className="scroll-thin absolute inset-0 z-10 overflow-y-auto bg-[color-mix(in_srgb,var(--bg)_80%,transparent)] backdrop-blur-[4px]"
    >
      <motion.div
        initial={{ y: 14, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
        className={`mx-auto px-4 py-6 md:px-8 md:py-8 ${wide ? "max-w-[1400px]" : "max-w-6xl"}`}
      >
        {(title || actions) && (
          <header className="mb-6 flex flex-wrap items-end gap-4">
            <div className="flex items-center gap-3">
              {Icon && <span className="grid size-11 place-items-center rounded-2xl bg-brand-grad text-white shadow-lg shadow-cyan-500/25"><Icon size={22} /></span>}
              <div>
                <h1 className="font-display text-2xl font-bold tracking-tight md:text-3xl">{title}</h1>
                {subtitle && <p className="mt-0.5 text-sm text-muted">{subtitle}</p>}
              </div>
            </div>
            {actions && <div className="ms-auto flex flex-wrap gap-2">{actions}</div>}
          </header>
        )}
        {children}
      </motion.div>
    </motion.div>
  );
}
