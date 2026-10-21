import { useEffect, useRef } from "react";
import { Crosshair } from "lucide-react";
import { onPointerMove } from "../../services/mapService";
import { formatLngLat } from "./mapUtils";

/** Live cursor coordinates. Updates the DOM directly — zero React re-renders on mousemove. */
export default function CoordinateDisplay() {
  const ref = useRef(null);
  useEffect(() => onPointerMove((ll) => { if (ref.current) ref.current.textContent = formatLngLat(ll.lng, ll.lat); }), []);
  return (
    <span className="notranslate flex items-center gap-1.5 tabular-nums" translate="no" title="Cursor coordinates">
      <Crosshair size={13} className="text-cyan-400" />
      <span ref={ref}>Move over the map</span>
    </span>
  );
}
