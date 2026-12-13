/**
 * Combined raster basemap with light OSM tiles and a dark-filtered OSM layer,
 * plus vessel GeoJSON source. Dark/light toggle via layout visibility.
 * Overlay sources/layers are declared as <Source> and <Layer> children of
 * <Map> in HormuzMap — react-map-gl manages their lifecycle and survives
 * any internal setStyle wipes via styledata listeners.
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
      tiles: ["https://tile.openstreetmap.org/{z}/{x}/{y}.png"],
      tileSize: 256,
      attribution: "© OpenStreetMap contributors",
      maxzoom: 19,
    },
    vessels: {
      type: "geojson" as const,
      data: { type: "FeatureCollection" as const, features: [] },
    },
  },
  layers: [
    { id: "base-light", type: "raster" as const, source: "raster-light", minzoom: 0, maxzoom: 19 },
    {
      id: "base-dark",
      type: "raster" as const,
      source: "raster-dark",
      minzoom: 0,
      maxzoom: 19,
      layout: { visibility: "none" as const },
      paint: {
        "raster-saturation": -0.85,
        "raster-brightness-min": 0.02,
        "raster-brightness-max": 0.38,
        "raster-contrast": 0.25,
        "raster-hue-rotate": 185,
      },
    },
  ] as any[],
};

export const MAP_CENTER: [number, number] = [55, 26];
export const MAP_DEFAULT_ZOOM = 5;
export const MAP_MIN_ZOOM = 2;
export const MAP_MAX_ZOOM = 18;
