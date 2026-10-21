import { useEffect } from "react";
import { useSelector } from "react-redux";
import { ROTATION } from "../components/map/mapConfig";
import { spinSuppressedFor } from "../services/mapService";

/** Slow globe rotation that pauses while the user interacts or the camera is flying. */
export function useAutoRotate(mapRef, ready) {
  const autoRotate = useSelector((s) => s.map.autoRotate);
  const enabled = useSelector((s) => s.ui.rotationEnabled);
  const projection = useSelector((s) => s.map.projection);
  const active = ready && autoRotate && enabled && projection === "globe";

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !active) return;
    let interacting = false;
    let timer = null;
    let stopped = false;

    const spin = () => {
      if (stopped || interacting) return;
      const wait = spinSuppressedFor();
      if (wait > 0) { clearTimeout(timer); timer = setTimeout(spin, wait + 50); return; }
      const zoom = map.getZoom();
      if (zoom >= ROTATION.maxSpinZoom) return;
      let dps = 360 / ROTATION.secondsPerRevolution;
      if (zoom > ROTATION.slowSpinZoom) dps *= (ROTATION.maxSpinZoom - zoom) / (ROTATION.maxSpinZoom - ROTATION.slowSpinZoom);
      const center = map.getCenter();
      center.lng -= dps;
      map.easeTo({ center, duration: 1000, easing: (n) => n });
    };
    const down = () => { interacting = true; };
    const up = () => { interacting = false; clearTimeout(timer); timer = setTimeout(spin, 800); };

    map.on("mousedown", down);
    map.on("touchstart", down);
    map.on("mouseup", up);
    map.on("touchend", up);
    map.on("dragend", up);
    map.on("moveend", spin);
    if (!map.isMoving()) spin();

    return () => {
      stopped = true;
      clearTimeout(timer);
      map.off("mousedown", down);
      map.off("touchstart", down);
      map.off("mouseup", up);
      map.off("touchend", up);
      map.off("dragend", up);
      map.off("moveend", spin);
    };
  }, [active, mapRef]);
}
