import { lazy } from "react";
import { createBrowserRouter, Navigate } from "react-router-dom";
import AppLayout from "../components/layout/AppLayout";

const Dashboard = lazy(() => import("../pages/Dashboard"));
const MapPage = lazy(() => import("../pages/MapPage"));
const Analytics = lazy(() => import("../pages/Analytics"));
const Reports = lazy(() => import("../pages/Reports"));
const Alerts = lazy(() => import("../pages/Alerts"));
const Settings = lazy(() => import("../pages/Settings"));
const FeatureGuide = lazy(() => import("../pages/FeatureGuide"));
const EarlyWarning = lazy(() => import("../pages/EarlyWarning"));
const SnowTrends = lazy(() => import("../pages/SnowTrends"));

// Old portal URLs keep working.
const LEGACY = { hkh: "hkh", artic: "arctic", antartic: "antarctic", projection: "projection", snowdepth: "snow-cover", extintglaciers: "extinct-glaciers", mountainranges: "mountain-ranges" };

export const router = createBrowserRouter([
  {
    element: <AppLayout />,
    children: [
      { path: "/", element: <Dashboard /> },
      { path: "/map", element: <Navigate to="/map/explorer" replace /> },
      { path: "/map/:sceneId", element: <MapPage /> },
      { path: "/analytics", element: <Analytics /> },
      { path: "/reports", element: <Reports /> },
      { path: "/alerts", element: <Alerts /> },
      { path: "/warning", element: <EarlyWarning /> },
      { path: "/trends", element: <SnowTrends /> },
      { path: "/settings", element: <Settings /> },
      { path: "/guide", element: <FeatureGuide /> },
      ...Object.entries(LEGACY).map(([from, to]) => ({ path: `/${from}`, element: <Navigate to={`/map/${to}`} replace /> })),
      { path: "*", element: <Navigate to="/" replace /> },
    ],
  },
]);
