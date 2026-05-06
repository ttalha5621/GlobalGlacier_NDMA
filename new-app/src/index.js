import React, { lazy, Suspense } from "react";
import { createRoot } from "react-dom/client";
import {
  createBrowserRouter,
  RouterProvider,
  Outlet,
} from "react-router-dom";
import 'bootstrap/dist/css/bootstrap.min.css';
import Navbar from "./component/Navbar";
import "./App.css";
import video from "./assets/Video_Data/bg_Animation.mp4";

const Home = lazy(() => import("./routes/Home"));
const HKH = lazy(() => import("./routes/HKH"));
const Artic = lazy(() => import("./routes/Artic"));
const Antartic = lazy(() => import("./routes/Antartic"));
const Projection = lazy(() => import("./routes/Projection"));
const SnowDepth = lazy(() => import("./routes/SnowDepth"));
const ExtintGlaciers = lazy(() => import("./routes/ExtintGlaciers"));
const MountainRanges = lazy(() => import("./routes/MountainRanges"));

const AppLayout = () => (
  <>
    <div className="background">
        <video
          className="background-video"
          width="100%"
          height="auto"
          autoPlay
          muted
          loop
          controls
        >
          <source src={video} type="video/mp4" />
          Your browser does not support the video tag.
        </video>
      <Navbar />
      <Suspense fallback={null}>
        <Outlet />
      </Suspense>
    </div>
  </>
);


const router = createBrowserRouter([
  {
    element: <AppLayout />,
    children: [
      {
        path: "/",
        element: <Home />,
      },
      {
        path: "/hkh",
        element: <HKH />,
      },
      {
        path: "/artic",
        element: <Artic/>,
      },
      {
        path: "/antartic",
        element: <Antartic />,
      },
      {
        path: "/projection",
        element: <Projection />,
      },
      {
        path: "/snowdepth",
        element: <SnowDepth />,
      },
      {
        path: "/extintglaciers",
        element: <ExtintGlaciers />,
      },
      {
        path: "/mountainranges",
        element: <MountainRanges />,
      },
    ],
  },
]);

createRoot(document.getElementById("root")).render(
  <RouterProvider router={router} />
);
