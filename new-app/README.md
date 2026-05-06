# Global Glacier Monitoring Portal

An interactive React portal for visualizing glacier, snow, sea-ice, mountain-range, and flood-projection datasets for disaster monitoring and climate awareness.

The portal combines Mapbox maps, NASA/GIBS raster layers, GeoServer WMS overlays, videos, and embedded geospatial dashboards into one navigation-focused application.

## Portal Experience

The application is designed as a full-screen monitoring dashboard:

- A video background creates a continuous geospatial monitoring environment.
- A sticky top navigation bar keeps the portal title, NDMA logo, and current group marker visible.
- A slide-out sidebar provides quick access to each monitoring module.
- Interactive Mapbox views support pan, zoom, rotate, fullscreen, play/pause globe animation, projection switching, and layer visibility controls.
- Video and image panels explain projection and regional glacier conditions visually.

## Main Modules

| Module | Route | Purpose |
| --- | --- | --- |
| Home | `/` | Shows three interactive global map panels for sea depth, sea ice concentration, and snow water equivalent. |
| HKH | `/hkh` | Focuses on the Hindu Kush Himalayan region with glacier and basin visualization layers plus supporting video panels. |
| Arctic | `/artic` | Displays Arctic monitoring visuals and geospatial context. |
| Antarctic | `/antartic` | Displays Antarctic monitoring visuals and geospatial context. |
| Projection | `/projection` | Presents flood projection media and supporting animated visualization. |
| Snow Depth | `/snowdepth` | Embeds an external snow-cover map for daily global snow monitoring. |
| Extinct Glaciers | `/extintglaciers` | Displays a GeoServer WMS layer for extinct glacier locations with visibility controls. |
| Mountain Ranges | `/mountainranges` | Displays mountain range overlays with map controls and layer toggle support. |

## Interactive Controls

Map-based screens include controls depending on the module:

- `+ / -`: Zoom the map.
- Compass / drag: Rotate and reposition the map.
- Fullscreen: Expand the map view when available.
- Play / Pause: Start or stop automatic map rotation.
- `2D / 3D`: Switch between globe and flat projection where supported.
- Eye icon: Show or hide raster overlay layers where supported.

## Technology Stack

- React 19
- React Router 7
- React Bootstrap
- Bootstrap 5
- Mapbox GL JS
- React Icons
- Create React App / react-scripts

## Environment Setup

Create a local `.env` file in the project root:

```env
REACT_APP_MAPBOX_ACCESS_TOKEN=your_mapbox_access_token_here
```

Important:

- `.env` is ignored by Git and must not be committed.
- Use `.env.example` as the safe template.
- Restart `npm start` after changing `.env` because Create React App loads environment variables at startup.
- If the token is missing, Mapbox maps will not load correctly.

## Installation

```bash
npm install
```

## Development

```bash
npm start
```

Open:

```text
http://localhost:3000
```

## Production Build

```bash
npm run build
```

The optimized output is generated in the `build` folder.

## Project Structure

```text
src/
  component/
    Navbar.jsx
    Sidebar.jsx
  config/
    mapbox.js
  routes/
    Home.jsx
    HKH.jsx
    Artic.jsx
    Antartic.jsx
    Projection.jsx
    SnowDepth.jsx
    ExtintGlaciers.jsx
    MountainRanges.jsx
    HomeRoutes/
      SeaDepth/
      SeaIceConcentration/
      SnowWaterEquivalent/
```

## Data Sources

The portal uses a combination of:

- Mapbox base maps.
- NASA GIBS raster tile services for snow and sea-ice datasets.
- GeoServer WMS layers for custom glacier and mountain-range overlays.
- Local video and image assets for projection and regional explanation panels.
- External embedded snow-cover dashboard for snow depth monitoring.

## Notes For Maintainers

- Route components are lazy-loaded in `src/index.js` to reduce the initial bundle size.
- Mapbox token access is centralized in `src/config/mapbox.js`.
- Large media files are ignored by `.gitignore`; keep deployment media availability in mind.
- Do not use `npm audit fix --force` without reviewing the impact because CRA can produce unsafe/broken dependency changes.

## Recommended Workflow

1. Add or update the local `.env` file.
2. Run `npm install`.
3. Run `npm start` for development.
4. Test each sidebar route.
5. Run `npm run build` before deployment.

## Security Reminder

Mapbox tokens and other service credentials must stay outside Git history. If a token is accidentally committed, rotate it in the provider dashboard and remove it from Git history before pushing.
