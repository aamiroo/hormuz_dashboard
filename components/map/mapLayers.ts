/**
 * Static GeoJSON data for map overlay layers.
 * Routes, ports, terminals, and risk zones for the Persian Gulf region.
 *
 * Coordinates verified against real-world geography.
 * All coordinates use [longitude, latitude] format (WGS84).
 */

/* ── Shipping Routes ── */
export const SHIPPING_ROUTES: GeoJSON.FeatureCollection = {
  type: "FeatureCollection",
  features: [
    {
      type: "Feature",
      properties: { name: "Strait of Hormuz — Main Channel", type: "main" },
      geometry: {
        type: "LineString",
        coordinates: [
          [54.5, 26.5], [54.8, 26.45], [55.0, 26.4],
          [55.3, 26.35], [55.6, 26.3], [55.9, 26.3],
          [56.1, 26.1], [56.3, 25.8], [56.5, 25.3], [56.5, 24.8],
        ],
      },
    },
    {
      type: "Feature",
      properties: { name: "Kuwait / Iraq → Strait Export Route", type: "export" },
      geometry: {
        type: "LineString",
        coordinates: [
          [48.0, 30.0], [48.5, 29.8], [49.0, 29.5],
          [50.0, 29.0], [51.0, 28.5], [52.0, 28.0],
          [53.0, 27.5], [54.0, 27.0], [54.5, 26.5],
        ],
      },
    },
    {
      type: "Feature",
      properties: { name: "Saudi Eastern Coast → Strait Export Route", type: "export" },
      geometry: {
        type: "LineString",
        coordinates: [
          [50.07, 26.64], [50.5, 26.4], [51.0, 26.2],
          [52.0, 26.0], [53.0, 25.8], [54.0, 25.8],
          [55.0, 26.0], [55.5, 26.2], [56.0, 26.3],
        ],
      },
    },
    {
      type: "Feature",
      properties: { name: "Iran Northern Coast Route", type: "coastal" },
      geometry: {
        type: "LineString",
        coordinates: [
          [56.27, 27.18], [55.5, 27.3], [54.5, 27.6],
          [53.5, 28.0], [52.0, 28.5], [51.0, 29.0],
          [50.0, 29.5], [49.1, 30.0], [48.5, 30.1],
        ],
      },
    },
    {
      type: "Feature",
      properties: { name: "Cross-Gulf Corridor (Bandar Abbas — Jebel Ali)", type: "corridor" },
      geometry: {
        type: "LineString",
        coordinates: [
          [56.27, 27.18], [56.1, 26.8], [55.8, 26.5],
          [55.5, 26.0], [55.3, 25.5], [55.06, 24.99],
        ],
      },
    },
    {
      type: "Feature",
      properties: { name: "Fujairah — East Approach", type: "approach" },
      geometry: {
        type: "LineString",
        coordinates: [
          [56.34, 25.13], [57.0, 25.0], [57.5, 24.9],
          [58.0, 24.8], [59.0, 24.6], [59.5, 24.4],
        ],
      },
    },
    {
      type: "Feature",
      properties: { name: "South Pars LNG Corridor → Strait", type: "lng" },
      geometry: {
        type: "LineString",
        coordinates: [
          [52.56, 27.47], [53.0, 27.0], [53.5, 26.8],
          [54.0, 26.5], [54.5, 26.3], [55.0, 26.2],
          [55.5, 26.2], [56.0, 26.3],
        ],
      },
    },
  ],
};

/* ── Ports ── */
export const PORTS: GeoJSON.FeatureCollection = {
  type: "FeatureCollection",
  features: [
    { type: "Feature", properties: { name: "Bandar Abbas", nameFa: "بندرعباس", country: "IR", capacity: "major" }, geometry: { type: "Point", coordinates: [56.27, 27.18] } },
    { type: "Feature", properties: { name: "Bandar Imam Khomeini", nameFa: "بندر امام خمینی", country: "IR", capacity: "major" }, geometry: { type: "Point", coordinates: [49.1, 30.4] } },
    { type: "Feature", properties: { name: "Bushehr", nameFa: "بوشهر", country: "IR", capacity: "medium" }, geometry: { type: "Point", coordinates: [50.83, 28.97] } },
    { type: "Feature", properties: { name: "Bandar Mahshahr", nameFa: "بندر ماهشهر", country: "IR", capacity: "medium" }, geometry: { type: "Point", coordinates: [49.19, 30.56] } },
    { type: "Feature", properties: { name: "Chabahar", nameFa: "چابهار", country: "IR", capacity: "growing" }, geometry: { type: "Point", coordinates: [60.63, 25.29] } },
    { type: "Feature", properties: { name: "Jebel Ali", nameFa: "جبل علی", country: "AE", capacity: "major" }, geometry: { type: "Point", coordinates: [55.06, 24.99] } },
    { type: "Feature", properties: { name: "Fujairah", nameFa: "فجیره", country: "AE", capacity: "major" }, geometry: { type: "Point", coordinates: [56.34, 25.13] } },
    { type: "Feature", properties: { name: "Khor Fakkan", nameFa: "خورفکان", country: "AE", capacity: "medium" }, geometry: { type: "Point", coordinates: [56.35, 25.33] } },
    { type: "Feature", properties: { name: "Ruwais", nameFa: "رویس", country: "AE", capacity: "major" }, geometry: { type: "Point", coordinates: [51.58, 24.11] } },
    { type: "Feature", properties: { name: "Mina Salman", nameFa: "مینا سلمان", country: "BH", capacity: "medium" }, geometry: { type: "Point", coordinates: [50.63, 26.23] } },
    { type: "Feature", properties: { name: "Dammam", nameFa: "دمام", country: "SA", capacity: "major" }, geometry: { type: "Point", coordinates: [50.17, 26.43] } },
    { type: "Feature", properties: { name: "Ras Laffan", nameFa: "راس لطفان", country: "QA", capacity: "major" }, geometry: { type: "Point", coordinates: [51.56, 25.93] } },
    { type: "Feature", properties: { name: "Umm Qasr", nameFa: "ام قصر", country: "IQ", capacity: "medium" }, geometry: { type: "Point", coordinates: [47.97, 30.03] } },
  ],
};

export { TERMINALS, RISK_ZONES } from "./mapLayersData";

/* ── Layer toggle registry ── */
export interface MapLayerDef {
  id: string;
  labelKey: string;
}

export const MAP_LAYER_DEFS: MapLayerDef[] = [
  { id: "heatmap", labelKey: "map.layer.heatmap" },
  { id: "routes", labelKey: "map.layer.routes" },
  { id: "ports", labelKey: "map.layer.ports" },
  { id: "terminals", labelKey: "map.layer.terminals" },
  { id: "riskZones", labelKey: "map.layer.riskZones" },
];
