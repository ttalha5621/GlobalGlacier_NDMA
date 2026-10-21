import { useMemo, useState } from "react";
import { useDispatch } from "react-redux";
import { motion } from "framer-motion";
import { BookOpen, Sparkles, Search } from "lucide-react";
import PageShell from "../components/layout/PageShell";
import { GlassButton } from "../components/ui/Glass";
import Markdown from "../components/assistant/Markdown";
import Icon from "../components/ui/Icon";
import LanguageMenu from "../components/layout/LanguageMenu";
import { FEATURE_GUIDE } from "../data/featureGuide";
import { openAssistant } from "../store/slices/uiSlice";

export default function FeatureGuide() {
  const dispatch = useDispatch();
  const [q, setQ] = useState("");
  const groups = useMemo(() => {
    const t = q.trim().toLowerCase();
    const list = t ? FEATURE_GUIDE.filter((f) => `${f.title} ${f.summary} ${f.keywords.join(" ")}`.toLowerCase().includes(t)) : FEATURE_GUIDE;
    return [...new Set(list.map((f) => f.group))].map((g) => [g, list.filter((f) => f.group === g)]);
  }, [q]);

  return (
    <PageShell title="Feature Guide" subtitle="Every feature of the portal explained. Translate it with 🌐, or ask the AI guide for more." icon={BookOpen} wide
      actions={<>
        <LanguageMenu />
        <GlassButton variant="accent" icon={Sparkles} onClick={() => dispatch(openAssistant("Give me a guided tour of all the features of this portal, in order of a typical workflow."))}>AI guided tour</GlassButton>
      </>}>
      <label className="glass mb-6 flex max-w-xl items-center gap-2 rounded-2xl px-4">
        <Search size={17} className="text-faint" />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Find a feature…" aria-label="Find a feature"
          className="h-12 w-full bg-transparent outline-none placeholder:text-[var(--text-faint)]" />
      </label>
      {groups.length === 0 && <p className="text-muted">No feature matches “{q}”. Try asking the AI guide.</p>}
      {groups.map(([group, items]) => (
        <section key={group} className="mb-8">
          <h2 className="mb-3 text-xs font-semibold uppercase tracking-[0.14em] text-faint">{group}</h2>
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {items.map((f, i) => (
              <motion.article key={f.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.03 }}
                className="glass flex flex-col rounded-2xl p-5">
                <div className="mb-3 flex items-center gap-3">
                  <span className="grid size-10 place-items-center rounded-xl bg-brand-grad text-white shadow-lg shadow-cyan-500/20"><Icon name={f.icon} size={19} /></span>
                  <h3 className="font-display font-semibold">{f.title}</h3>
                </div>
                <p className="text-sm leading-relaxed text-muted">{f.summary}</p>
                <div className="mt-3 rounded-xl bg-[var(--glass-soft)] p-3 text-muted">
                  <div className="mb-1 text-[11px] font-semibold uppercase tracking-wider text-faint">How to use</div>
                  <Markdown text={f.steps.map((s, n) => `${n + 1}. ${s}`).join("\n")} />
                </div>
                <button type="button" onClick={() => dispatch(openAssistant(`Explain the "${f.title}" feature in more detail with a practical NDMA example.`))}
                  className="mt-auto inline-flex items-center gap-1.5 self-start pt-3 text-sm font-medium text-violet-400 hover:underline">
                  <Sparkles size={14} /> Explain with AI
                </button>
              </motion.article>
            ))}
          </div>
        </section>
      ))}
    </PageShell>
  );
}
