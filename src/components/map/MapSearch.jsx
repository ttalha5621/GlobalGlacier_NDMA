import { useEffect, useMemo, useRef, useState } from "react";
import { useDispatch } from "react-redux";
import { useNavigate, useLocation } from "react-router-dom";
import mapboxgl from "mapbox-gl";
import { Search, MapPin, Layers, Orbit, Crosshair, LoaderCircle } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { ENV, HAS_MAPBOX_TOKEN } from "../../config/env";
import { MAP_LAYERS } from "./mapLayers";
import { SCENES } from "./mapScenes";
import { parseCoordinates } from "./mapUtils";
import { flyTo, getMap, fitBounds, fitLayerExtent } from "../../services/mapService";
import { layerExtent } from "../../services/geoServer";
import { getLayer } from "./mapLayers";
import { setLayerVisible } from "../../store/slices/mapSlice";
import { cx } from "../../utils/cx";

let marker = null;
function dropMarker(lngLat) {
  const map = getMap();
  if (!map) return;
  marker?.remove();
  const el = document.createElement("div");
  el.className = "size-4 rounded-full border-2 border-white bg-cyan-500 shadow-[0_0_0_6px_rgba(6,182,212,0.3)]";
  marker = new mapboxgl.Marker({ element: el }).setLngLat(lngLat).addTo(map);
}

/** Global GIS search: coordinates, modules, layers and places (Mapbox Geocoding). */
export default function MapSearch({ className, autoFocus, onDone }) {
  const [q, setQ] = useState("");
  const [placeResult, setPlaceResult] = useState({ term: "", items: [] });
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const inputRef = useRef(null);
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const onMap = location.pathname.startsWith("/map");

  // "/" focuses search from anywhere.
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "/" && !/input|textarea|select/i.test(document.activeElement?.tagName)) { e.preventDefault(); inputRef.current?.focus(); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // Debounced, cancellable place search.
  useEffect(() => {
    const term = q.trim();
    if (term.length < 3 || !HAS_MAPBOX_TOKEN || parseCoordinates(term)) return;
    const ctrl = new AbortController();
    const t = setTimeout(async () => {
      setLoading(true);
      try {
        const url = `https://api.mapbox.com/geocoding/v5/mapbox.places/${encodeURIComponent(term)}.json?limit=5&types=country,region,district,place,locality,poi&access_token=${ENV.MAPBOX_ACCESS_TOKEN}`;
        const res = await fetch(url, { signal: ctrl.signal });
        const data = await res.json();
        setPlaceResult({ term, items: (data.features || []).map((f) => ({ kind: "place", id: f.id, label: f.text, sub: f.place_name, center: f.center, bbox: f.bbox })) });
      } catch { /* aborted or offline: keep local results */ }
      setLoading(false);
    }, 300);
    return () => { clearTimeout(t); ctrl.abort(); };
  }, [q]);

  const results = useMemo(() => {
    const places = placeResult.term === q.trim() ? placeResult.items : [];
    const term = q.trim().toLowerCase();
    if (!term) return [];
    const out = [];
    const coords = parseCoordinates(term);
    if (coords) out.push({ kind: "coord", id: "coord", label: `Go to ${coords[1].toFixed(4)}, ${coords[0].toFixed(4)}`, sub: "Coordinates (lat, lng)", center: coords });
    SCENES.filter((s) => `${s.title} ${s.short}`.toLowerCase().includes(term)).slice(0, 3)
      .forEach((s) => out.push({ kind: "module", id: s.id, label: s.title, sub: "Monitoring module" }));
    MAP_LAYERS.filter((l) => `${l.name} ${l.source}`.toLowerCase().includes(term)).slice(0, 4)
      .forEach((l) => out.push({ kind: "layer", id: l.id, label: l.name, sub: `Layer · ${l.source}` }));
    return [...out, ...places];
  }, [q, placeResult]);

  const choose = (r) => {
    if (!r) return;
    if (r.kind === "module") navigate(`/map/${r.id}`);
    if (r.kind === "layer") {
      dispatch(setLayerVisible({ id: r.id, visible: true }));
      if (!onMap) navigate("/map/explorer");
      layerExtent(getLayer(r.id)).then((b) => setTimeout(() => fitLayerExtent(b), onMap ? 0 : 450));
    }
    if (r.kind === "coord" || r.kind === "place") {
      if (!onMap) navigate("/map/explorer");
      setTimeout(() => {
        if (r.bbox) fitBounds(r.bbox); else flyTo({ center: r.center, zoom: r.kind === "coord" ? 9 : 8 });
        dropMarker(r.center);
      }, onMap ? 0 : 350);
    }
    setOpen(false);
    setQ("");
    inputRef.current?.blur();
    onDone?.();
  };

  const icons = { coord: Crosshair, module: Orbit, layer: Layers, place: MapPin };
  return (
    <div className={cx("relative", className)}>
      <label className="glass-soft flex h-10 items-center gap-2 rounded-xl px-3 focus-within:ring-2 focus-within:ring-cyan-400/50">
        <Search size={16} className="text-faint" />
        <input
          ref={inputRef} value={q} autoFocus={autoFocus}
          onChange={(e) => { setQ(e.target.value); setOpen(true); setActive(0); }}
          onFocus={() => setOpen(true)}
          onBlur={() => setTimeout(() => setOpen(false), 150)}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown") { e.preventDefault(); setActive((a) => Math.min(a + 1, results.length - 1)); }
            if (e.key === "ArrowUp") { e.preventDefault(); setActive((a) => Math.max(a - 1, 0)); }
            if (e.key === "Enter") choose(results[active]);
            if (e.key === "Escape") inputRef.current?.blur();
          }}
          role="combobox" aria-expanded={open && results.length > 0} aria-controls="ggp-search-results" aria-autocomplete="list"
          aria-label="Search places, layers, modules or coordinates"
          placeholder="Search places, layers, coordinates…"
          className="w-full bg-transparent text-sm outline-none placeholder:text-[var(--text-faint)]"
        />
        {loading && q.trim().length >= 3 ? <LoaderCircle size={15} className="animate-spin text-cyan-400" /> : <kbd className="hidden rounded-md border border-glass px-1.5 text-[10px] text-faint lg:inline">/</kbd>}
      </label>
      <AnimatePresence>
        {open && results.length > 0 && (
          <motion.ul id="ggp-search-results" role="listbox" initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }}
            className="glass-strong scroll-thin absolute inset-x-0 top-full z-50 mt-2 max-h-80 overflow-y-auto rounded-2xl p-1.5">
            {results.map((r, i) => {
              const I = icons[r.kind];
              return (
                <li key={`${r.kind}-${r.id}`} role="option" aria-selected={i === active}>
                  <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => choose(r)} onMouseEnter={() => setActive(i)}
                    className={cx("flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-start", i === active && "bg-[var(--glass-hover)]")}>
                    <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-[var(--glass-hover)] text-cyan-400"><I size={15} /></span>
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-medium">{r.label}</span>
                      <span className="block truncate text-xs text-muted">{r.sub}</span>
                    </span>
                  </button>
                </li>
              );
            })}
          </motion.ul>
        )}
      </AnimatePresence>
    </div>
  );
}
