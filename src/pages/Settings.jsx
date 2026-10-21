import { useDispatch, useSelector } from "react-redux";
import { Settings as SettingsIcon, Sun, Moon, Server, Sparkles, Languages, RefreshCw, Ruler, Orbit, Satellite } from "lucide-react";
import PageShell from "../components/layout/PageShell";
import { GlassCard, GlassTabs, Toggle, GlassButton, GlassBadge, StatusDot } from "../components/ui/Glass";
import { setTheme, setUnits, setRotationEnabled } from "../store/slices/uiSlice";
import { setBasemap } from "../store/slices/mapSlice";
import { checkGeoServer } from "../store/slices/statusSlice";
import { BASEMAPS } from "../components/map/mapConfig";
import { ENV, HAS_GEMINI, HAS_MAPBOX_TOKEN } from "../config/env";
import { STATUS_COLORS } from "../config/theme";
import LanguageMenu from "../components/layout/LanguageMenu";
import LayerHealth from "../components/dashboard/LayerHealth";
import { getLanguage } from "../services/googleTranslate";

function Row({ icon: Icon, title, desc, children }) {
  return (
    <div className="flex flex-wrap items-center gap-4 border-t border-glass py-4 first:border-t-0 first:pt-0 last:pb-0">
      <span className="grid size-9 place-items-center rounded-xl bg-[var(--glass-hover)] text-cyan-400"><Icon size={17} /></span>
      <div className="min-w-0 flex-1">
        <div className="text-sm font-medium">{title}</div>
        {desc && <div className="text-xs text-muted">{desc}</div>}
      </div>
      <div>{children}</div>
    </div>
  );
}

export default function Settings() {
  const dispatch = useDispatch();
  const theme = useSelector((s) => s.ui.theme);
  const units = useSelector((s) => s.ui.units);
  const rotation = useSelector((s) => s.ui.rotationEnabled);
  const basemap = useSelector((s) => s.map.basemap);
  const gs = useSelector((s) => s.status.geoserver);
  const lang = useSelector((s) => s.status.language);
  return (
    <PageShell title="Settings" subtitle="Preferences are saved in this browser." icon={SettingsIcon}>
      <div className="grid gap-4 lg:grid-cols-2">
        <GlassCard className="p-5">
          <h2 className="mb-4 font-display font-semibold">Appearance & map</h2>
          <Row icon={theme === "dark" ? Moon : Sun} title="Theme" desc="Dark command-centre or light">
            <GlassTabs value={theme} onChange={(v) => dispatch(setTheme(v))} tabs={[{ value: "dark", label: "Dark" }, { value: "light", label: "Light" }]} />
          </Row>
          <Row icon={Satellite} title="Default basemap">
            <select value={basemap} onChange={(e) => dispatch(setBasemap(e.target.value))} aria-label="Default basemap"
              className="glass-soft h-9 rounded-xl px-3 text-sm outline-none [&>option]:bg-slate-900">
              {BASEMAPS.map((b) => <option key={b.id} value={b.id}>{b.label}</option>)}
            </select>
          </Row>
          <Row icon={Ruler} title="Measurement units">
            <GlassTabs value={units} onChange={(v) => dispatch(setUnits(v))} tabs={[{ value: "metric", label: "Metric" }, { value: "imperial", label: "Imperial" }]} />
          </Row>
          <Row icon={Orbit} title="Globe rotation" desc="Allow modules to slowly rotate the globe">
            <Toggle checked={rotation} onChange={(v) => dispatch(setRotationEnabled(v))} label="Globe rotation" />
          </Row>
        </GlassCard>

        <GlassCard className="p-5">
          <h2 className="mb-4 font-display font-semibold">Language & AI</h2>
          <Row icon={Languages} title="Interface language" desc={`Google Translate · current: ${getLanguage(lang).label}`}>
            <LanguageMenu />
          </Row>
          <Row icon={Sparkles} title="AI feature guide" desc={HAS_GEMINI ? `Google Gemini · ${ENV.GEMINI_MODEL}` : "Add VITE_GEMINI_API_KEY to .env to enable Gemini answers"}>
            <GlassBadge tone={HAS_GEMINI ? "emerald" : "amber"}>{HAS_GEMINI ? "Connected" : "Offline guide"}</GlassBadge>
          </Row>
        </GlassCard>

        <GlassCard className="p-5 lg:col-span-2">
          <h2 className="mb-4 font-display font-semibold">Connections</h2>
          <Row icon={Server} title="GeoServer" desc={<span className="notranslate">{ENV.GEOSERVER_DIRECT_URL || "Not configured"}{ENV.GEOSERVER_URL !== ENV.GEOSERVER_DIRECT_URL ? " (via app proxy)" : ""} · workspace {ENV.GEOSERVER_WORKSPACE}</span>}>
            <div className="flex items-center gap-3">
              <span className="flex items-center gap-2 text-sm"><StatusDot color={STATUS_COLORS[gs] || STATUS_COLORS.unknown} /> {gs}</span>
              <GlassButton icon={RefreshCw} onClick={() => dispatch(checkGeoServer())}>Test</GlassButton>
            </div>
          </Row>
          <Row icon={Satellite} title="Mapbox" desc="Basemaps, geocoding search">
            <GlassBadge tone={HAS_MAPBOX_TOKEN ? "emerald" : "red"}>{HAS_MAPBOX_TOKEN ? "Token loaded from .env" : "Token missing"}</GlassBadge>
          </Row>
        </GlassCard>

        <LayerHealth />
      </div>
    </PageShell>
  );
}
