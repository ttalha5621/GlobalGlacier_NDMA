import React from "react";
import { createRoot } from "react-dom/client";
import {
  createBrowserRouter,
  RouterProvider,
  Outlet,
} from "react-router-dom";
import 'bootstrap/dist/css/bootstrap.min.css';
import Navbar from "./component/Navbar";
import Home from "./routes/Home";
import HKH from "./routes/HKH";
import Artic from "./routes/Artic";
import Antartic from "./routes/Antartic";
import "./App.css";
import video from "./assets/Video_Data/bg_Animation.mp4";
import Projection from "./routes/Projection";
import SnowDepth from "./routes/SnowDepth";
import ExtintGlaciers from "./routes/ExtintGlaciers";
import MountainRanges from "./routes/MountainRanges";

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
      <Outlet />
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
