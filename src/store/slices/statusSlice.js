import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { pingGeoServer } from "../../services/geoServer";
import { notify } from "./uiSlice";

export const checkGeoServer = createAsyncThunk("status/checkGeoServer", async (_, { dispatch, getState }) => {
  const prev = getState().status.geoserver;
  const result = await pingGeoServer();
  if (result === "offline" && prev !== "offline") {
    dispatch(notify({ type: "warning", title: "GeoServer unreachable", message: "Unable to reach the GeoServer. NDMA layers may not load — please check the network or VPN connection." }));
  }
  if (result === "online" && prev === "offline") {
    dispatch(notify({ type: "success", title: "GeoServer connected", message: "The GeoServer connection has been restored." }));
  }
  return result;
});

const statusSlice = createSlice({
  name: "status",
  initialState: { geoserver: "checking", lastChecked: null, sessionStart: Date.now(), language: "en" },
  reducers: {
    setLanguage: (s, a) => { s.language = a.payload; },
  },
  extraReducers: (b) => {
    b.addCase(checkGeoServer.pending, (s) => { if (s.geoserver === "unconfigured") return; if (!s.lastChecked) s.geoserver = "checking"; });
    b.addCase(checkGeoServer.fulfilled, (s, a) => { s.geoserver = a.payload; s.lastChecked = Date.now(); });
    b.addCase(checkGeoServer.rejected, (s) => { s.geoserver = "offline"; s.lastChecked = Date.now(); });
  },
});

export const { setLanguage } = statusSlice.actions;
export default statusSlice.reducer;
