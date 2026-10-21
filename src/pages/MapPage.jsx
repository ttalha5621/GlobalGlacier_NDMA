import { useEffect } from "react";
import { useParams, Navigate, useLocation } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { motion, AnimatePresence } from "framer-motion";
import { Sparkles, ExternalLink, TrendingUp } from "lucide-react";
import { getScene } from "../components/map/mapScenes";
import { getLayer } from "../components/map/mapLayers";
import { applyScene, toggleLayer, selectVisibleLayerIds, setBasemap, setTerrain } from "../store/slices/mapSlice";
import { parseShareParams } from "../services/shareLink";
import TimelapsePanel from "../components/map/TimelapsePanel";
import { setMapPanel, closeMapPanel, openAssistant } from "../store/slices/uiSlice";
import MapControls from "../components/map/MapControls";
import LayerControl from "../components/map/LayerControl";
import BasemapSwitcher from "../components/map/BasemapSwitcher";
import MapLegend from "../components/map/MapLegend";
import MeasureTool from "../components/map/MeasureTool";
import MediaPanel from "../components/map/MediaPanel";
import Icon from "../components/ui/Icon";
import { cx } from "../utils/cx";

function SceneHeader({ scene }) {
  const dispatch = useDispatch();
  const visible = useSelector(selectVisibleLayerIds);
  const quick = scene.pick || [];
  return (
    <motion.div key={scene.id} data-scene-header initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}
      className="glass-strong pointer-events-auto w-full max-w-md rounded-2xl p-3.5">
      <div className="flex items-start gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-xl text-white shadow-lg" style={{ background: `linear-gradient(135deg, ${scene.color}, #1e40af)` }}>
          <Icon name={scene.icon} size={20} />
        </span>
        <div className="min-w-0 flex-1">
          <h1 className="font-display text-base font-semibold leading-tight">{scene.title}</h1>
          <p className="mt-0.5 hidden text-xs leading-relaxed text-muted sm:block">{scene.summary}</p>
        </div>
        <div className="flex shrink-0 gap-1.5">
          <button type="button" onClick={() => dispatch(openAssistant({ layerId: scene.focus || scene.layers?.at(-1), prompt: `Explain the "${scene.title}" module: what it shows, the key numbers in its data, why it matters for disaster management, and how to use it step by step.` }))}
            className="grid size-8 place-items-center rounded-lg bg-accent-grad text-white" aria-label="Explain this module with AI" title="Explain with AI">
            <Sparkles size={15} />
          </button>
          <button type="button" onClick={() => dispatch(openAssistant({ layerId: scene.focus || scene.layers?.at(-1), prompt: `What is the future outlook for the "${scene.title}" module's data? Give current state, observed trend, predictions for 2030, 2050 and 2100, and what it means for Pakistan.` }))}
            className="grid size-8 place-items-center rounded-lg bg-brand-grad text-white" aria-label="Future outlook with AI" title="Future outlook (AI)">
            <TrendingUp size={15} />
          </button>
        </div>
      </div>
      {quick.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-1.5" role="group" aria-label="Quick layers">
          {quick.map((id) => {
            const def = getLayer(id);
            const on = visible.includes(id);
            return (
              <button key={id} type="button" aria-pressed={on} onClick={() => dispatch(toggleLayer(id))}
                className={cx("rounded-full px-2.5 py-1 text-[11px] font-semibold transition", on ? "bg-brand-grad text-white" : "glass-soft text-muted hover-glass")}>
                {def.name}
              </button>
            );
          })}
        </div>
      )}
      {scene.id === "snow-cover" && (
        <a href="https://worldview.earthdata.nasa.gov/?l=MODIS_Terra_L3_Snow_Extent_8Day,VIIRS_NOAA20_NDSI_Snow_Cover" target="_blank" rel="noreferrer" className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-cyan-400 hover:underline">
          Open in NASA Worldview <ExternalLink size={12} />
        </a>
      )}
    </motion.div>
  );
}

export default function MapPage() {
  const { sceneId = "explorer" } = useParams();
  const scene = getScene(sceneId);
  const dispatch = useDispatch();
  const panel = useSelector((s) => s.ui.mapPanel);
  const { search } = useLocation();

  useEffect(() => {
    if (!scene) return;
    const shared = parseShareParams(search);
    if (shared) {
      // Opened from a shared link: restore exactly what the sender saw.
      if (shared.basemap) dispatch(setBasemap(shared.basemap));
      dispatch(setTerrain(shared.terrain));
      dispatch(applyScene({ id: scene.id, layers: shared.layers, exactLayers: true, camera: shared.camera, projection: shared.terrain ? "mercator" : scene.projection, autoRotate: false }));
      return;
    }
    dispatch(applyScene({ id: scene.id, layers: scene.layers, projection: scene.projection, autoRotate: Boolean(scene.autoRotate) }));
    if (scene.media && window.matchMedia("(min-width: 1024px)").matches) dispatch(setMapPanel("media"));
    else dispatch(closeMapPanel());
    // eslint-disable-next-line react-hooks/exhaustive-deps -- shared params are read once when the module opens
  }, [scene, dispatch]);

  if (!scene) return <Navigate to="/map/explorer" replace />;

  const close = () => dispatch(closeMapPanel());
  const panels = {
    layers: <LayerControl onClose={close} />,
    basemap: <BasemapSwitcher onClose={close} />,
    legend: <MapLegend onClose={close} />,
    tools: <MeasureTool onClose={close} />,
    timelapse: <TimelapsePanel onClose={close} />,
    media: scene.media ? <MediaPanel media={scene.media} title={scene.short} onClose={close} /> : null,
  };
  const activePanel = panel && panels[panel];

  return (
    <div className="pointer-events-none absolute inset-0 z-10">
      {/* Toolbar: left column on desktop, bottom bar on mobile */}
      <div className="absolute bottom-10 left-1/2 -translate-x-1/2 md:bottom-auto md:left-4 md:top-4 md:translate-x-0">
        <MapControls hasMedia={Boolean(scene.media)} />
      </div>

      <AnimatePresence mode="wait">
        {activePanel && (
          <motion.div key={panel} data-map-panel
            initial={{ opacity: 0, x: -12 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -12 }} transition={{ duration: 0.18 }}
            className={cx(
              "pointer-events-auto absolute inset-x-2 bottom-28 flex max-h-[52%] md:inset-x-auto md:bottom-4 md:left-[76px] md:top-4 md:max-h-none",
              panel === "media" ? "md:w-[420px]" : "md:w-[340px]",
            )}>
            <div className="flex max-h-full w-full flex-col md:h-fit md:max-h-full">{activePanel}</div>
          </motion.div>
        )}
      </AnimatePresence>

      {scene.id !== "explorer" && (
        <div className={cx("absolute left-2 right-14 top-2 flex justify-start md:left-auto md:right-16 md:top-4 md:justify-end",
          activePanel && "hidden xl:flex", "lg:left-auto")}>
          <SceneHeader scene={scene} />
        </div>
      )}
    </div>
  );
}
