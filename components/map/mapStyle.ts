/**
 * Combined raster basemap with both light (OSM) and dark (CARTO) tiles,
 * plus a vessels GeoJSON source+layer baked into the style so maplibre-gl v6
 * processes them during initial style loading (avoids tile-pipeline issues with
 * imperatively added GeoJSON sources).
 * Dark/light toggle is handled imperatively via layout visibility —
 * no setStyle() call, so sources/layers are never wiped.
 */
export const MAP_STYLE = {
  version: 8 as const,
  sources: {
    "raster-light": {
      type: "raster" as const,
      tiles: ["https://tile.openstreetmap.org/{z}/{x}/{y}.png"],
      tileSize: 256,
      attribution: "© OpenStreetMap contributors",
      maxzoom: 19,
    },
    "raster-dark": {
      type: "raster" as const,
      tiles: ["https://a.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}.png"],
      tileSize: 256,
      attribution: "© OpenStreetMap contributors © CARTO",
      maxzoom: 19,
    },
    vessels: {
      type: "geojson" as const,
      data: { type: "FeatureCollection" as const, features: [] },
    },
  },
  layers: [
    {
      id: "base-light",
      type: "raster" as const,
      source: "raster-light",
      minzoom: 0,
      maxzoom: 19,
    },
    {
      id: "base-dark",
      type: "raster" as const,
      source: "raster-dark",
      minzoom: 0,
      maxzoom: 19,
      layout: { visibility: "none" as const },
    },
    // Vessel layer added programmatically in onMapLoad (needs triangle icon)
  ],
};

export const HORMUZ_CENTER: [number, number] = [54, 32.5];
export const HORMUZ_DEFAULT_ZOOM = 3.8;
export const HORMUZ_MIN_ZOOM = 2;
export const HORMUZ_MAX_ZOOM = 18;
