import { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { FileText, Camera, Printer, ImageDown, Map as MapIcon } from "lucide-react";
import { Link } from "react-router-dom";
import PageShell from "../components/layout/PageShell";
import { GlassCard, GlassButton, GlassInput } from "../components/ui/Glass";
import { captureMapImage, getViewSnapshot } from "../services/mapService";
import { selectVisibleLayerIds } from "../store/slices/mapSlice";
import { notify } from "../store/slices/uiSlice";
import { getLayer } from "../components/map/mapLayers";
import { getScene } from "../components/map/mapScenes";
import { getBasemap } from "../components/map/mapConfig";
import { formatLngLat } from "../components/map/mapUtils";

export default function Reports() {
  const dispatch = useDispatch();
  const visible = useSelector(selectVisibleLayerIds);
  const sceneId = useSelector((s) => s.map.lastMapScene);
  const basemap = useSelector((s) => s.map.basemap);
  const [title, setTitle] = useState("Glacier situation snapshot");
  const [notes, setNotes] = useState("");
  const [shot, setShot] = useState(null);
  const [busy, setBusy] = useState(false);

  const capture = async () => {
    setBusy(true);
    try {
      const image = await captureMapImage();
      setShot({ image, view: getViewSnapshot(), time: new Date() });
    } catch {
      dispatch(notify({ type: "error", title: "Capture failed", message: "The map could not be captured. A data service may block image export (CORS).", log: false }));
    }
    setBusy(false);
  };

  const download = () => {
    const a = document.createElement("a");
    a.href = shot.image;
    a.download = `ndma-map-${shot.time.toISOString().slice(0, 16).replace(/[:T]/g, "-")}.png`;
    a.click();
  };

  const scene = getScene(sceneId);
  return (
    <PageShell title="Reports" subtitle="Capture the current map and produce a printable situation snapshot." icon={FileText}
      actions={<>
        <GlassButton variant="primary" icon={Camera} loading={busy} onClick={capture}>Capture map</GlassButton>
        <GlassButton icon={ImageDown} disabled={!shot} onClick={download}>Download PNG</GlassButton>
        <GlassButton variant="accent" icon={Printer} disabled={!shot} onClick={() => window.print()}>Print / PDF</GlassButton>
      </>}>
      <div className="mb-4 grid gap-3 md:grid-cols-[1fr_1.4fr]">
        <GlassInput label="Report title" value={title} onChange={(e) => setTitle(e.target.value)} />
        <label className="block">
          <span className="mb-1.5 block text-xs font-medium text-muted">Notes</span>
          <textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={2} placeholder="Observations, actions, follow-ups…"
            className="glass-soft w-full rounded-xl px-3 py-2 text-sm outline-none placeholder:text-[var(--text-faint)] focus:ring-2 focus:ring-cyan-400/40" />
        </label>
      </div>

      {!shot ? (
        <GlassCard className="grid place-items-center px-6 py-16 text-center">
          <Camera size={30} className="mb-3 text-cyan-400" />
          <p className="font-semibold">No map captured yet</p>
          <p className="mt-1 max-w-sm text-sm text-muted">Set up the map with the layers and view you need, then capture it here.</p>
          <div className="mt-4 flex gap-2">
            <Link to={`/map/${sceneId || "explorer"}`}><GlassButton icon={MapIcon}>Go to map</GlassButton></Link>
            <GlassButton variant="primary" icon={Camera} loading={busy} onClick={capture}>Capture current map</GlassButton>
          </div>
        </GlassCard>
      ) : (
        <article id="report-sheet" className="overflow-hidden rounded-2xl bg-white text-slate-900 shadow-2xl">
          <header className="flex items-center gap-4 px-6 py-5" style={{ background: "linear-gradient(135deg,#1e3a8a,#0891b2 60%,#059669)" }}>
            <div className="text-white">
              <div className="text-xs uppercase tracking-[0.2em] opacity-80">NDMA · Global Glacier Monitoring Portal</div>
              <h2 className="font-display text-2xl font-bold">{title}</h2>
            </div>
            <div className="ms-auto text-end text-xs text-white/85">{shot.time.toLocaleString()}</div>
          </header>
          <img src={shot.image} alt="Captured map" className="block w-full" />
          <div className="grid gap-6 p-6 md:grid-cols-3">
            <section>
              <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-500">Map view</h3>
              <dl className="space-y-1 text-sm">
                <div><dt className="inline text-slate-500">Module: </dt><dd className="inline font-medium">{scene?.title || "Map Explorer"}</dd></div>
                <div><dt className="inline text-slate-500">Centre: </dt><dd className="inline font-medium">{formatLngLat(shot.view.center[0], shot.view.center[1], 3)}</dd></div>
                <div><dt className="inline text-slate-500">Zoom: </dt><dd className="inline font-medium">{shot.view.zoom.toFixed(2)}</dd></div>
                <div><dt className="inline text-slate-500">Basemap: </dt><dd className="inline font-medium">{getBasemap(basemap).label}</dd></div>
              </dl>
            </section>
            <section>
              <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-500">Active layers</h3>
              {visible.length ? (
                <ul className="space-y-1 text-sm">
                  {visible.map((id) => { const l = getLayer(id); return (
                    <li key={id} className="flex items-center gap-2"><span className="size-2.5 rounded-sm" style={{ background: l.color }} />{l.name} <span className="text-xs text-slate-500">· {l.source}</span></li>
                  ); })}
                </ul>
              ) : <p className="text-sm text-slate-500">Basemap only</p>}
            </section>
            <section>
              <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-500">Notes</h3>
              <p className="whitespace-pre-wrap text-sm">{notes || "—"}</p>
            </section>
          </div>
        </article>
      )}
    </PageShell>
  );
}
