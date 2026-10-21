import { useDispatch, useSelector, useStore } from "react-redux";
import { Layers, Satellite, ListChecks, Ruler, Globe, Map as MapIcon, Play, Pause, Film, Mountain, History, Share2 } from "lucide-react";
import { IconButton } from "../ui/Glass";
import { setMapPanel } from "../../store/slices/uiSlice";
import { toggleProjection, setAutoRotate, toggleTerrain } from "../../store/slices/mapSlice";
import { copyShareLink } from "../../services/shareLink";
import { notify } from "../../store/slices/uiSlice";

/** Floating vertical toolbar — the entry point to every map panel. */
export default function MapControls({ hasMedia }) {
  const dispatch = useDispatch();
  const panel = useSelector((s) => s.ui.mapPanel);
  const projection = useSelector((s) => s.map.projection);
  const autoRotate = useSelector((s) => s.map.autoRotate);
  const tool = useSelector((s) => s.map.activeTool);
  const terrain = useSelector((s) => s.map.terrain);
  const store = useStore();
  const items = [
    { id: "layers", icon: Layers, label: "Layers" },
    { id: "basemap", icon: Satellite, label: "Basemap" },
    { id: "legend", icon: ListChecks, label: "Legend" },
    { id: "tools", icon: Ruler, label: "Measure, inspect & area analysis", dot: Boolean(tool) },
    { id: "timelapse", icon: History, label: "Snow & ice time-lapse" },
    ...(hasMedia ? [{ id: "media", icon: Film, label: "Module media" }] : []),
  ];
  return (
    <nav aria-label="Map tools" className="glass-strong pointer-events-auto flex flex-row gap-1 rounded-2xl p-1.5 md:flex-col">
      {items.map((it) => (
        <span key={it.id} className="relative">
          <IconButton icon={it.icon} label={it.label} tooltipSide="right" active={panel === it.id} onClick={() => dispatch(setMapPanel(it.id))} />
          {it.dot && <span className="absolute end-1 top-1 size-2 rounded-full bg-cyan-400" />}
        </span>
      ))}
      <span className="mx-1 my-0.5 w-px bg-[var(--border)] md:mx-0.5 md:h-px md:w-auto" />
      <IconButton
        icon={projection === "globe" ? MapIcon : Globe}
        label={projection === "globe" ? "Switch to 2D map" : "Switch to 3D globe"}
        tooltipSide="right"
        onClick={() => dispatch(toggleProjection())}
      />
      <IconButton
        icon={Mountain}
        label={terrain ? "Turn off 3D terrain" : "Show 3D terrain"}
        tooltipSide="right"
        active={terrain}
        onClick={() => dispatch(toggleTerrain())}
      />
      <IconButton
        icon={Share2}
        label="Copy link to this view"
        tooltipSide="right"
        onClick={async () => {
          const ok = await copyShareLink(store.getState());
          dispatch(notify({ type: "success", title: ok ? "Link copied" : "Link ready", message: ok ? "Anyone with access to the portal can open this exact view." : "Copy the link from the address bar.", log: false }));
        }}
      />
      <IconButton
        icon={autoRotate ? Pause : Play}
        label={autoRotate ? "Pause globe rotation" : "Rotate globe"}
        tooltipSide="right"
        disabled={projection !== "globe"}
        className="disabled:opacity-40"
        onClick={() => dispatch(setAutoRotate(!autoRotate))}
      />
    </nav>
  );
}
