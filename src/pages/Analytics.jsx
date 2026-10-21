import { useMemo, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import { ChartColumn, RefreshCw, Map as MapIcon, Clock, Database, LocateFixed } from "lucide-react";
import PageShell from "../components/layout/PageShell";
import BarList from "../components/dashboard/BarList";
import TrendCharts from "../components/dashboard/TrendCharts";
import { GlassCard, GlassButton, GlassBadge, GlassSkeleton } from "../components/ui/Glass";
import { cx } from "../utils/cx";
import { MAP_LAYERS, LAYER_CATEGORIES, DATA_SOURCES } from "../components/map/mapLayers";
import { fetchFeatureCount } from "../services/geoServer";
import { toggleLayer, selectVisibleLayerIds } from "../store/slices/mapSlice";
import { formatLngLat } from "../components/map/mapUtils";
import { getLayer } from "../components/map/mapLayers";

const vectorLayers = MAP_LAYERS.filter((l) => l.provider === "geoserver" && l.vector);
const yearLayers = MAP_LAYERS.filter((l) => l.year);

function Card({ title, icon: Icon, action, children, className }) {
  return (
    <GlassCard className={cx("p-5", className)}>
      <div className="mb-4 flex items-center gap-2">
        <Icon size={17} className="text-cyan-400" />
        <h2 className="font-display font-semibold">{title}</h2>
        <div className="ms-auto">{action}</div>
      </div>
      {children}
    </GlassCard>
  );
}

export default function Analytics() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const layers = useSelector((s) => s.map.layers);
  const visible = useSelector(selectVisibleLayerIds);
  const view = useSelector((s) => s.map.view);
  const [counts, setCounts] = useState({});
  const [loading, setLoading] = useState(false);
  const ctrl = useRef(null);

  const byCategory = useMemo(() => Object.entries(LAYER_CATEGORIES).map(([id, c]) => ({ label: c.label, value: MAP_LAYERS.filter((l) => l.category === id).length })), []);
  const bySource = useMemo(() => DATA_SOURCES.map((s) => ({ label: s, value: MAP_LAYERS.filter((l) => l.source === s).length })), []);

  const fetchCounts = async () => {
    ctrl.current?.abort();
    ctrl.current = new AbortController();
    setLoading(true);
    const res = await Promise.allSettled(vectorLayers.map((l) => fetchFeatureCount(l.layer, { signal: ctrl.current.signal })));
    setCounts(Object.fromEntries(res.map((r, i) => [vectorLayers[i].id, r.status === "fulfilled" ? r.value : "n/a"])));
    setLoading(false);
  };
  const okCounts = Object.values(counts).filter((v) => typeof v === "number").length;

  return (
    <PageShell title="Analytics" subtitle="Catalogue statistics, glacier time series and live GeoServer feature counts." icon={ChartColumn} wide>
      <div className="grid gap-4 lg:grid-cols-3">
        <Card title="Layers by theme" icon={ChartColumn}><BarList rows={byCategory} label="Layers by theme" /></Card>
        <Card title="Layers by source" icon={Database}><BarList rows={bySource} label="Layers by source" /></Card>
        <Card title="Current map view" icon={LocateFixed}>
          <dl className="grid grid-cols-2 gap-3 text-sm">
            <div className="col-span-2"><dt className="text-xs text-muted">Centre</dt><dd className="notranslate font-medium">{formatLngLat(view.center[0], view.center[1], 3)}</dd></div>
            <div><dt className="text-xs text-muted">Zoom</dt><dd className="font-medium tabular-nums">{view.zoom.toFixed(2)}</dd></div>
            <div><dt className="text-xs text-muted">Bearing</dt><dd className="font-medium tabular-nums">{Math.round(view.bearing)}°</dd></div>
          </dl>
          <div className="mt-4 text-xs text-muted">Visible layers ({visible.length})</div>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            {visible.length ? visible.map((id) => <GlassBadge key={id} tone="cyan">{getLayer(id).name}</GlassBadge>) : <span className="text-sm text-faint">None</span>}
          </div>
        </Card>

        <Card title="Snow & ice time series · 2016–2026" icon={Clock} className="lg:col-span-3"
          action={<GlassButton icon={MapIcon} onClick={() => navigate("/map/hkh")}>View on map</GlassButton>}>
          <p className="mb-3 text-sm text-muted">Switch on years to compare glacier extent. Lower the opacity of the newer year in the Layers panel to see change.</p>
          <div className="grid grid-cols-4 gap-2 sm:grid-cols-6 lg:grid-cols-11">
            {yearLayers.map((l) => {
              const on = layers[l.id].visible;
              return (
                <button key={l.id} type="button" aria-pressed={on} onClick={() => dispatch(toggleLayer(l.id))}
                  className={cx("rounded-xl p-2.5 text-center transition", on ? "ring-2 ring-cyan-400 bg-[var(--glass-hover)]" : "glass-soft hover-glass")}>
                  <span className="mx-auto mb-1.5 block h-1.5 w-full rounded-full" style={{ background: l.color }} />
                  <span className="text-sm font-semibold tabular-nums">{l.year}</span>
                </button>
              );
            })}
          </div>
        </Card>

        <TrendCharts />

        <Card title="GeoServer feature counts (WFS)" icon={Database} className="lg:col-span-3"
          action={<GlassButton variant="primary" icon={RefreshCw} loading={loading} onClick={fetchCounts}>Fetch counts</GlassButton>}>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[480px] text-sm">
              <thead><tr className="text-left text-xs text-muted"><th className="pb-2 font-medium">Layer</th><th className="pb-2 font-medium">Theme</th><th className="pb-2 font-medium">GeoServer name</th><th className="pb-2 text-end font-medium">Features</th></tr></thead>
              <tbody>
                {vectorLayers.map((l) => (
                  <tr key={l.id} className="border-t border-glass">
                    <td className="py-2.5 font-medium"><span className="me-2 inline-block size-2.5 rounded-sm" style={{ background: l.color }} />{l.name}</td>
                    <td className="py-2.5 text-muted">{LAYER_CATEGORIES[l.category].label}</td>
                    <td className="notranslate py-2.5 text-xs text-faint">{l.layer}</td>
                    <td className="py-2.5 text-end tabular-nums">
                      {loading ? <GlassSkeleton className="ms-auto h-4 w-12" /> : counts[l.id] === undefined ? <span className="text-faint">—</span> : counts[l.id] === "n/a" ? <span className="text-faint">Unavailable</span> : counts[l.id].toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {Object.keys(counts).length > 0 && !loading && okCounts === 0 && (
            <p className="mt-3 text-xs text-amber-400">GeoServer did not return counts. Check that the server is reachable and that CORS is enabled for WFS requests.</p>
          )}
        </Card>
      </div>
    </PageShell>
  );
}
