import { useState } from "react";
import { Activity, CircleCheck, CircleX, CircleDashed, LoaderCircle } from "lucide-react";
import { GlassCard, GlassButton, GlassBadge } from "../ui/Glass";
import { MAP_LAYERS, LAYER_CATEGORIES } from "../map/mapLayers";
import { checkLayerHealth } from "../../services/geoServer";

const ICON = { ok: [CircleCheck, "text-emerald-400"], empty: [CircleDashed, "text-amber-400"], error: [CircleX, "text-red-400"] };

/** Tests every layer with a real tile request — proves each one is running and has data. */
export default function LayerHealth() {
  const [results, setResults] = useState({});
  const [running, setRunning] = useState(false);
  const run = async () => {
    setRunning(true);
    setResults({});
    // 4 at a time: fast, without flooding GeoServer.
    const queue = [...MAP_LAYERS];
    const worker = async () => {
      while (queue.length) {
        const def = queue.shift();
        setResults((r) => ({ ...r, [def.id]: { status: "checking" } }));
        const res = await checkLayerHealth(def);
        setResults((r) => ({ ...r, [def.id]: res }));
      }
    };
    await Promise.all([worker(), worker(), worker(), worker()]);
    setRunning(false);
  };
  const vals = Object.values(results);
  const ok = vals.filter((r) => r.status === "ok").length;
  const bad = vals.filter((r) => r.status === "error" || r.status === "empty").length;
  return (
    <GlassCard className="p-5 lg:col-span-2">
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <Activity size={17} className="text-cyan-400" />
        <h2 className="font-display font-semibold">Layer health check</h2>
        {vals.length > 0 && !running && (
          <GlassBadge tone={bad ? "amber" : "emerald"}>{ok}/{MAP_LAYERS.length} running with data</GlassBadge>
        )}
        <GlassButton variant="primary" icon={Activity} loading={running} className="ms-auto" onClick={run}>{vals.length ? "Run again" : "Check all layers"}</GlassButton>
      </div>
      <p className="mb-3 text-xs text-muted">Requests one real map tile from every layer (NDMA GeoServer, NASA, GLIMS) and checks that it loads and contains data.</p>
      {vals.length > 0 && (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[520px] text-sm">
            <thead><tr className="text-left text-xs text-muted"><th className="pb-2 font-medium">Layer</th><th className="pb-2 font-medium">Source</th><th className="pb-2 font-medium">Result</th><th className="pb-2 text-end font-medium">Time</th></tr></thead>
            <tbody>
              {MAP_LAYERS.map((l) => {
                const r = results[l.id];
                if (!r) return null;
                const [I, cls] = ICON[r.status] || [LoaderCircle, "animate-spin text-cyan-400"];
                return (
                  <tr key={l.id} className="border-t border-glass">
                    <td className="py-2"><span className="flex items-center gap-2"><I size={15} className={cls} />{l.name}</span></td>
                    <td className="py-2 text-xs text-muted">{l.source} · {LAYER_CATEGORIES[l.category].label}</td>
                    <td className="py-2 text-xs text-muted">{r.status === "checking" ? "Checking…" : r.detail}</td>
                    <td className="py-2 text-end text-xs tabular-nums text-faint">{r.ms != null ? `${r.ms} ms` : ""}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </GlassCard>
  );
}
