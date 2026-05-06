const mapboxAccessToken = process.env.REACT_APP_MAPBOX_ACCESS_TOKEN;

if (!mapboxAccessToken) {
  // CRA injects REACT_APP_* variables at build/start time.
  console.warn("Missing REACT_APP_MAPBOX_ACCESS_TOKEN in .env");
}

export default mapboxAccessToken;
