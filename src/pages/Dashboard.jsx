import { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { Layers, Activity, Orbit, Database, Bell, Clock, ArrowRight, Sparkles, Map as MapIcon, Languages } from "lucide-react";
import PageShell from "../components/layout/PageShell";
import KpiCard from "../components/dashboard/KpiCard";
import Icon from "../components/ui/Icon";
import { GlassButton, GlassBadge, StatusDot } from "../components/ui/Glass";
import { MAP_LAYERS, DATA_SOURCES } from "../components/map/mapLayers";
import { SCENES, DASHBOARD_SCENE } from "../components/map/mapScenes";
import { applyScene, selectVisibleLayerIds } from "../store/slices/mapSlice";
import { openAssistant } from "../store/slices/uiSlice";
import { STATUS_COLORS } from "../config/theme";

const GRADS = {
  blue: "linear-gradient(135deg,#2563eb,#06b6d4)",
  emerald: "linear-gradient(135deg,#059669,#22c55e)",
  purple: "linear-gradient(135deg,#7c3aed,#3b82f6)",
  amber: "linear-gradient(135deg,#f59e0b,#f97316)",
  red: "linear-gradient(135deg,#ef4444,#f97316)",
  cyan: "linear-gradient(135deg,#0891b2,#10b981)",
};

const SOURCE_STATUS = (src, gs) => (src === "NDMA GeoServer" ? gs : "online");

export default function Dashboard() {
  const dispatch = useDispatch();
  const active = useSelector(selectVisibleLayerIds).length;
  const alerts = useSelector((s) => s.ui.alerts.filter((a) => a.type === "error" || a.type === "warning").length);
  const gs = useSelector((s) => s.status.geoserver);
  const lastChecked = useSelector((s) => s.status.lastChecked);

  useEffect(() => {
    dispatch(applyScene({ id: "dashboard", layers: DASHBOARD_SCENE.layers, projection: "globe", autoRotate: true }));
  }, [dispatch]);

  const now = new Date();
  return (
    <PageShell wide>
      {/* Hero */}
      <motion.section initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
        className="glass gradient-border relative mb-6 overflow-hidden rounded-3xl p-6 md:p-8">
        <div className="pointer-events-none absolute -end-20 -top-24 size-80 rounded-full bg-cyan-500/25 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 end-40 size-72 rounded-full bg-violet-600/25 blur-3xl" />
        <div className="relative flex flex-wrap items-end gap-6">
          <div className="max-w-2xl">
            <GlassBadge tone="cyan" className="mb-3"><StatusDot color={STATUS_COLORS.online} pulse /> Live monitoring · {now.toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long", year: "numeric" })}</GlassBadge>
            <h1 className="font-display text-3xl font-bold leading-tight tracking-tight md:text-5xl">
              Watching the world’s <span className="text-grad">ice</span>, <br className="hidden md:block" />protecting downstream lives.
            </h1>
            <p className="mt-3 max-w-xl text-sm text-muted md:text-base">
              Glacier, snow, sea-ice and GLOF hazard intelligence for NDMA on one interactive map — from the Hindu Kush Himalaya to both poles.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link to="/map/explorer"><GlassButton variant="primary" icon={MapIcon} className="h-11 px-5">Open map</GlassButton></Link>
            <GlassButton variant="accent" icon={Sparkles} className="h-11 px-5" onClick={() => dispatch(openAssistant("Give me a short tour of all the features of this portal."))}>AI tour</GlassButton>
            <Link to="/guide"><GlassButton icon={Languages} className="h-11 px-5">Feature guide</GlassButton></Link>
          </div>
        </div>
      </motion.section>

      {/* KPIs */}
      <section aria-label="Key indicators" className="mb-8 grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        <KpiCard index={0} label="Data layers" value={MAP_LAYERS.length} icon={Layers} gradient={GRADS.blue} hint="In the catalogue" />
        <KpiCard index={1} label="Active layers" value={active} icon={Activity} gradient={GRADS.emerald} hint="Visible on the map" />
        <KpiCard index={2} label="Monitoring modules" value={SCENES.length} icon={Orbit} gradient={GRADS.purple} hint="Regions & themes" />
        <KpiCard index={3} label="Data sources" value={DATA_SOURCES.length + 1} icon={Database} gradient={GRADS.cyan} hint="Incl. Mapbox basemaps" />
        <KpiCard index={4} label="Active alerts" value={alerts} icon={Bell} gradient={alerts ? GRADS.red : GRADS.amber} hint={alerts ? "Need attention" : "All clear"} />
        <KpiCard index={5} label="Last updated" icon={Clock} gradient={GRADS.amber}
          display={<span className="text-2xl">{(lastChecked ? new Date(lastChecked) : now).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</span>}
          hint="Source health check" />
      </section>

      {/* Modules */}
      <section aria-labelledby="mods" className="mb-8">
        <div className="mb-3 flex items-center justify-between">
          <h2 id="mods" className="font-display text-lg font-semibold">Monitoring modules</h2>
          <Link to="/map/explorer" className="inline-flex items-center gap-1 text-sm font-medium text-cyan-400 hover:underline">All layers <ArrowRight size={14} /></Link>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {SCENES.map((s, i) => (
            <motion.article key={s.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.03 * i }}
              className="glass group relative flex flex-col overflow-hidden rounded-2xl p-4 transition hover:border-[var(--border-strong)]">
              <div className="pointer-events-none absolute inset-x-0 top-0 h-1" style={{ background: `linear-gradient(90deg, ${s.color}, transparent)` }} />
              <div className="flex items-start gap-3">
                <span className="grid size-11 shrink-0 place-items-center rounded-xl text-white shadow-lg" style={{ background: `linear-gradient(135deg, ${s.color}, #1e3a8a)` }}>
                  <Icon name={s.icon} size={20} />
                </span>
                <div className="min-w-0">
                  <h3 className="font-semibold">{s.title}</h3>
                  <p className="mt-0.5 text-xs leading-relaxed text-muted">{s.summary}</p>
                </div>
              </div>
              <div className="mt-4 flex items-center gap-2">
                <Link to={`/map/${s.id}`} className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-brand-grad px-3 text-xs font-semibold text-white">Open <ArrowRight size={13} /></Link>
                <button type="button" onClick={() => dispatch(openAssistant({ layerId: s.focus || s.layers?.at(-1), prompt: `Explain the "${s.title}" module, the key numbers in its data, and how NDMA staff should use it.` }))}
                  className="glass-soft hover-glass inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-xs font-medium">
                  <Sparkles size={13} className="text-violet-400" /> Explain
                </button>
                {s.media && <GlassBadge tone="purple" className="ms-auto">{s.media.length} media</GlassBadge>}
              </div>
            </motion.article>
          ))}
        </div>
      </section>

      {/* Sources */}
      <section aria-labelledby="srcs">
        <h2 id="srcs" className="mb-3 font-display text-lg font-semibold">Data sources</h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
          {[...DATA_SOURCES, "Mapbox"].map((src) => {
            const st = src === "Mapbox" ? "online" : SOURCE_STATUS(src, gs);
            const count = MAP_LAYERS.filter((l) => l.source === src).length;
            return (
              <div key={src} className="glass flex items-center gap-3 rounded-2xl p-3.5">
                <StatusDot color={STATUS_COLORS[st] || STATUS_COLORS.unknown} pulse={st === "online"} />
                <div className="min-w-0">
                  <div className="truncate text-sm font-medium">{src}</div>
                  <div className="text-xs text-muted">{src === "Mapbox" ? "Basemaps & search" : `${count} layer${count === 1 ? "" : "s"}`}</div>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </PageShell>
  );
}
