import { Suspense, useEffect, useRef } from "react";
import { Outlet, useLocation } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import Navbar from "./Navbar";
import Sidebar from "./Sidebar";
import StatusBar from "./StatusBar";
import Toasts from "../common/Toasts";
import MapboxMap from "../map/MapboxMap";
import MapStatusOverlay from "../map/MapStatusOverlay";
import AssistantPanel from "../assistant/AssistantPanel";
import { GlassLoader } from "../ui/Glass";
import { checkGeoServer } from "../../store/slices/statusSlice";
import { loadGoogleTranslate } from "../../services/googleTranslate";

export default function AppLayout() {
  const stageRef = useRef(null);
  const location = useLocation();
  const dispatch = useDispatch();
  const language = useSelector((s) => s.status.language);

  // GeoServer health check: now and every 2 minutes.
  useEffect(() => {
    dispatch(checkGeoServer());
    const id = setInterval(() => dispatch(checkGeoServer()), 120000);
    return () => clearInterval(id);
  }, [dispatch]);

  // Re-apply a previously chosen Google Translate language on load.
  useEffect(() => {
    if (language !== "en") loadGoogleTranslate().catch(() => {});
  }, [language]);

  const section = location.pathname.startsWith("/map") ? "map" : location.pathname;

  return (
    <div className="flex h-dvh flex-col">
      <Navbar />
      <div className="flex min-h-0 flex-1">
        <Sidebar />
        <main id="main" ref={stageRef} className="relative min-w-0 flex-1 overflow-hidden bg-[#040814]">
          <MapboxMap fullscreenRef={stageRef} />
          <MapStatusOverlay />
          <Suspense fallback={<div className="absolute inset-0 z-10 grid place-items-center"><GlassLoader /></div>}>
            <Outlet key={section} />
          </Suspense>
        </main>
      </div>
      <StatusBar />
      <Toasts />
      <AssistantPanel />
    </div>
  );
}
