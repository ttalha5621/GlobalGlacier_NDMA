import { useEffect, useRef, useState } from "react";
import mapboxgl from "mapbox-gl";
import "mapbox-gl/dist/mapbox-gl.css";
import { useDispatch, useSelector, useStore } from "react-redux";
import { ENV, HAS_MAPBOX_TOKEN } from "../../config/env";
import { DEFAULT_VIEW, GLOBE_FOG, getBasemap } from "./mapConfig";
import { getScene } from "./mapScenes";
import { registerMap, unregisterMap, emitPointer, flyTo } from "../../services/mapService";
import { setMapStatus, setView } from "../../store/slices/mapSlice";
import { notify } from "../../store/slices/uiSlice";
import { useLayerSync } from "../../hooks/useLayerSync";
import { useAutoRotate } from "../../hooks/useAutoRotate";
import { useMapTools } from "../../hooks/useMapTools";
import { useFeaturePopups } from "../../hooks/useFeaturePopups";
import { flyToKeepPitch } from "../../services/mapService";
import { debounce } from "./mapUtils";

/**
 * The application's single Mapbox engine.
 * It is mounted once in the app shell and never re-created on navigation;
 * pages drive it through Redux (scenes, layers, basemap, tools).
 */
export default function MapboxMap({ fullscreenRef }) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const basemapRef = useRef(null);
  const [styleVersion, setStyleVersion] = useState(0);
  const [ready, setReady] = useState(false);
  const dispatch = useDispatch();
  const store = useStore();

  const basemap = useSelector((s) => s.map.basemap);
  const projection = useSelector((s) => s.map.projection);
  const sceneNonce = useSelector((s) => s.map.sceneNonce);
  const terrain = useSelector((s) => s.map.terrain);
  const units = useSelector((s) => s.ui.units);
  const scaleRef = useRef(null);

  // ---- Initialise exactly once ----
  useEffect(() => {
    if (!HAS_MAPBOX_TOKEN) {
      dispatch(setMapStatus("error"));
      return;
    }
    mapboxgl.accessToken = ENV.MAPBOX_ACCESS_TOKEN;
    const { map: m, ui } = store.getState();
    const scene = getScene(m.sceneId);
    const start = getBasemap(m.basemap);
    basemapRef.current = start.id;

    const map = new mapboxgl.Map({
      container: containerRef.current,
      style: start.url,
      center: scene?.camera.center || DEFAULT_VIEW.center,
      zoom: scene?.camera.zoom ?? DEFAULT_VIEW.zoom,
      projection: m.projection,
      attributionControl: false,
      fadeDuration: 150,
      maxPitch: 70,
    });
    mapRef.current = map;

    map.addControl(new mapboxgl.AttributionControl({ compact: true }), "bottom-right");
    map.addControl(new mapboxgl.NavigationControl({ visualizePitch: true }), "top-right");
    map.addControl(new mapboxgl.GeolocateControl({ positionOptions: { enableHighAccuracy: true }, showUserHeading: true }), "top-right");
    map.addControl(new mapboxgl.FullscreenControl({ container: fullscreenRef?.current || undefined }), "top-right");
    scaleRef.current = new mapboxgl.ScaleControl({ maxWidth: 110, unit: ui.units === "imperial" ? "imperial" : "metric" });
    map.addControl(scaleRef.current, "bottom-left");

    map.on("style.load", () => {
      const proj = store.getState().map.projection;
      map.setProjection(proj);
      if (proj === "globe") map.setFog(GLOBE_FOG);
      setStyleVersion((v) => v + 1);
    });
    // Ready as soon as the basemap style is usable. (Mapbox's "load" event waits for EVERY first-view tile,
    // so one slow or unreachable WMS server kept the whole map stuck on "Loading map…".)
    map.once("style.load", () => {
      registerMap(map);
      setReady(true);
      dispatch(setMapStatus("ready"));
    });
    map.on("error", (e) => {
      if (e.sourceId) return; // tile errors handled in useLayerSync
      if (import.meta.env.DEV) console.warn("[map]", e.error?.message || e.error);
      const status = e.error?.status;
      if (status === 401 || status === 403) {
        dispatch(setMapStatus("error"));
        dispatch(notify({ type: "error", title: "Map unavailable", message: "The Mapbox access token was rejected. Please check VITE_MAPBOX_ACCESS_TOKEN." }));
      }
    });

    let frame = 0;
    map.on("mousemove", (e) => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => emitPointer(e.lngLat));
    });
    const pushView = debounce(() => {
      const c = map.getCenter();
      dispatch(setView({ center: [c.lng, c.lat], zoom: map.getZoom(), bearing: map.getBearing(), pitch: map.getPitch() }));
    }, 400);
    map.on("moveend", pushView);

    // Resize whenever the container changes (sidebar, mobile nav, window).
    let rf = 0;
    const ro = new ResizeObserver(() => { cancelAnimationFrame(rf); rf = requestAnimationFrame(() => map.resize()); });
    ro.observe(containerRef.current);

    return () => {
      pushView.cancel();
      cancelAnimationFrame(frame);
      cancelAnimationFrame(rf);
      ro.disconnect();
      unregisterMap(map);
      map.remove();
      mapRef.current = null;
      setReady(false);
      setStyleVersion(0);
    };
  }, [dispatch, store, fullscreenRef]);

  // ---- Basemap: swap style on the same instance ----
  useEffect(() => {
    const map = mapRef.current;
    if (!map || basemapRef.current === basemap) return;
    basemapRef.current = basemap;
    map.setStyle(getBasemap(basemap).url, { diff: false }); // full reload → style.load → layers re-attached
  }, [basemap]);

  // ---- Projection ----
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !styleVersion) return;
    // While a new basemap style is loading, the "style.load" handler applies the projection instead.
    if (!map.isStyleLoaded()) return;
    try {
      map.setProjection(projection);
      map.setFog(projection === "globe" ? GLOBE_FOG : null);
    } catch (e) {
      console.warn("[map] projection update skipped:", e.message);
    }
  }, [projection, styleVersion]);

  // ---- Scale units ----
  useEffect(() => { scaleRef.current?.setUnit(units === "imperial" ? "imperial" : "metric"); }, [units]);

  // ---- Scene camera ----
  useEffect(() => {
    if (!ready || !sceneNonce) return;
    const { sceneId, cameraOverride, terrain: t3d } = store.getState().map;
    const cam = cameraOverride || getScene(sceneId)?.camera;
    if (!cam) return;
    if (t3d && !cameraOverride) flyToKeepPitch(cam); else flyTo(cam);
  }, [sceneNonce, ready, store]);

  // ---- 3D terrain (Mapbox Terrain-DEM) — re-applied after every style load ----
  const prevTerrain = useRef(terrain);
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !styleVersion) return;
    // Tilt only when the user toggles 3D — never on a style reload, and never over a camera flight
    // (e.g. a shared link that already carries its own pitch).
    const toggled = prevTerrain.current !== terrain;
    prevTerrain.current = terrain;
    try {
      if (terrain) {
        if (!map.getSource("ggp-dem")) map.addSource("ggp-dem", { type: "raster-dem", url: "mapbox://mapbox.mapbox-terrain-dem-v1", tileSize: 512, maxzoom: 14 });
        map.setTerrain({ source: "ggp-dem", exaggeration: 1.6 });
        if (toggled && !map.isMoving() && map.getPitch() < 30) map.easeTo({ pitch: 62, duration: 1200 });
      } else {
        map.setTerrain(null);
        if (toggled && !map.isMoving() && map.getPitch() > 0) map.easeTo({ pitch: 0, duration: 900 });
      }
    } catch { /* style still loading — next style.load re-applies */ }
  }, [terrain, styleVersion]);

  useLayerSync(mapRef, styleVersion);
  useAutoRotate(mapRef, ready);
  useMapTools(mapRef, styleVersion);
  useFeaturePopups(mapRef, ready);

  return (
    <div
      ref={containerRef}
      className="notranslate"
      // Inline style: mapbox-gl.css sets .mapboxgl-map { position: relative }, which would collapse the map to 0px height.
      style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }}
      translate="no"
      role="region"
      aria-label="Interactive glacier monitoring map"
    />
  );
}
