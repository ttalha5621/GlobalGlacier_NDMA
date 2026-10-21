import { useEffect } from "react";
import mapboxgl from "mapbox-gl";
import { useStore } from "react-redux";
import { MAP_LAYERS } from "../components/map/mapLayers";
import { escapeHtml } from "../components/map/mapUtils";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const has = (v) => v !== undefined && v !== null && v !== "" && !["NA", "Na", "Unknown", "Unnamed", "+"].includes(v);
const num = (v) => (Number(v) ? Number(v).toLocaleString("en-US") : v);

/** Rich popup for one GLOF event (fields from the GeoServer GLOF inventory). */
function glofHtml(p) {
  const year = has(p.Year_exact) ? p.Year_exact : has(p.Year_appro) ? `~${p.Year_appro}` : "unknown year";
  const when = `${has(p.Day) ? p.Day + " " : ""}${Number(p.Month) ? MONTHS[Number(p.Month) - 1] + " " : ""}${year}`;
  const rows = [
    ["Glacier", p.Glacier_na], ["Lake", has(p.Lake_name) && p.Lake_name !== "Unnamed" ? p.Lake_name : null], ["Lake type", p.Lake_type],
    ["River basin", p.River_Basi], ["Region", [p.Province, p.Country].filter(has).join(", ")], ["Lake elevation", has(p.Elev_lake) ? `${num(p.Elev_lake)} m` : null],
    ["Trigger", p.Driver_GLO], ["Mechanism", p.Mechanism], ["Volume", has(p.Volume) ? `${num(p.Volume)} m³` : null],
    ["Peak discharge", has(p.Discharge_) ? `${num(p.Discharge_)} m³/s` : null], ["Lives lost", p.Lives_tota], ["Infrastructure", p.Infra],
    ["Repeat lake", p.Repeat === "Y" ? "Yes — this lake has burst before" : null], ["Transboundary", p.Transbound === "Y" ? "Yes" : null],
  ].filter(([, v]) => has(v));
  return `<div style="min-width:230px;max-width:300px">
    <div style="font-size:11px;text-transform:uppercase;letter-spacing:.08em;color:#f97316;font-weight:700">GLOF event</div>
    <div style="font-size:15px;font-weight:600;margin:2px 0 6px">${escapeHtml(when)}</div>
    <table style="font-size:12px;border-collapse:collapse">${rows.map(([k, v]) => `<tr><td style="opacity:.6;padding:2px 10px 2px 0;vertical-align:top;white-space:nowrap">${k}</td><td style="padding:2px 0">${escapeHtml(String(v).slice(0, 160))}</td></tr>`).join("")}</table>
    ${has(p.Ref_scient) ? `<div style="font-size:10.5px;opacity:.55;margin-top:6px">Source: ${escapeHtml(String(p.Ref_scient).slice(0, 140))}</div>` : ""}
  </div>`;
}

/** Click popups + pointer cursor for interactive (vector) layers. Disabled while a map tool is active. */
export function useFeaturePopups(mapRef, ready) {
  const store = useStore();
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready) return;
    const ids = MAP_LAYERS.filter((l) => l.interactive).map((l) => `ggp-lyr-${l.id}`);
    const popup = new mapboxgl.Popup({ maxWidth: "320px", closeButton: true });
    const onClick = (e) => {
      if (store.getState().map.activeTool) return;
      const f = e.features?.[0];
      if (!f) return;
      popup.setLngLat(f.geometry.coordinates || e.lngLat).setHTML(glofHtml(f.properties)).addTo(map);
    };
    const enter = () => { if (!store.getState().map.activeTool) map.getCanvas().style.cursor = "pointer"; };
    const leave = () => { if (!store.getState().map.activeTool) map.getCanvas().style.cursor = ""; };
    ids.forEach((id) => { map.on("click", id, onClick); map.on("mouseenter", id, enter); map.on("mouseleave", id, leave); });
    return () => {
      popup.remove();
      ids.forEach((id) => { map.off("click", id, onClick); map.off("mouseenter", id, enter); map.off("mouseleave", id, leave); });
    };
  }, [mapRef, ready, store]);
}
