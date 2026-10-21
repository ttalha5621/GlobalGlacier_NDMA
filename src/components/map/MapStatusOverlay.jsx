import { useSelector } from "react-redux";
import { MapPinOff } from "lucide-react";
import { GlassLoader } from "../ui/Glass";
import { HAS_MAPBOX_TOKEN } from "../../config/env";

export default function MapStatusOverlay() {
  const status = useSelector((s) => s.map.status);
  if (status === "ready") return null;
  return (
    <div className="pointer-events-none absolute inset-0 z-[5] grid place-items-center p-6">
      <div className="glass-strong pointer-events-auto max-w-sm rounded-2xl p-5 text-center">
        {status === "loading" ? (
          <GlassLoader label="Loading map…" />
        ) : (
          <>
            <MapPinOff className="mx-auto mb-2 text-red-400" />
            <p className="font-semibold">Map unavailable</p>
            <p className="mt-1 text-sm text-muted">
              {HAS_MAPBOX_TOKEN
                ? "The map service could not be reached. Please check your connection or the Mapbox token."
                : "Add VITE_MAPBOX_ACCESS_TOKEN to the .env file and restart the dev server."}
            </p>
          </>
        )}
      </div>
    </div>
  );
}
