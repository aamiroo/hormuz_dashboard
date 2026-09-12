/** Terminals and risk zones — split for file size. */

/* ── Terminals (oil/LNG) ── */
export const TERMINALS: GeoJSON.FeatureCollection = {
  type: "FeatureCollection",
  features: [
    { type: "Feature", properties: { name: "Kharg Island Terminal", nameFa: "ترمینال جزیره خارگ", country: "IR", type: "oil", capacity: "major" }, geometry: { type: "Point", coordinates: [50.33, 29.3] } },
    { type: "Feature", properties: { name: "Lavan Island Terminal", nameFa: "ترمینال جزیره لاوان", country: "IR", type: "oil", capacity: "medium" }, geometry: { type: "Point", coordinates: [53.35, 26.82] } },
    { type: "Feature", properties: { name: "Sirri Island Terminal", nameFa: "ترمینال جزیره سیری", country: "IR", type: "oil", capacity: "medium" }, geometry: { type: "Point", coordinates: [54.54, 25.9] } },
    { type: "Feature", properties: { name: "Assaluyeh (South Pars)", nameFa: "عسلویه (پارس جنوبی)", country: "IR", type: "lng", capacity: "major" }, geometry: { type: "Point", coordinates: [52.56, 27.47] } },
    { type: "Feature", properties: { name: "Ras Laffan LNG Terminal", nameFa: "ترمینال ال‌ان‌جی راس لطفان", country: "QA", type: "lng", capacity: "major" }, geometry: { type: "Point", coordinates: [51.58, 25.95] } },
    { type: "Feature", properties: { name: "Ruwais Oil Terminal", nameFa: "ترمینال نفتی رویس", country: "AE", type: "oil", capacity: "major" }, geometry: { type: "Point", coordinates: [51.56, 24.12] } },
    { type: "Feature", properties: { name: "Fujairah Oil Terminal", nameFa: "ترمینال نفتی فجیره", country: "AE", type: "oil", capacity: "major" }, geometry: { type: "Point", coordinates: [56.36, 25.12] } },
    { type: "Feature", properties: { name: "Mina Al Ahmadi Terminal", nameFa: "ترمینال میناالاحمدی", country: "KW", type: "oil", capacity: "major" }, geometry: { type: "Point", coordinates: [49.76, 29.07] } },
    { type: "Feature", properties: { name: "Ras Tanura Terminal", nameFa: "ترمینال راس التنوره", country: "SA", type: "oil", capacity: "major" }, geometry: { type: "Point", coordinates: [50.07, 26.64] } },
  ],
};

/* ── Risk Zones (polygon areas) ── */
export const RISK_ZONES: GeoJSON.FeatureCollection = {
  type: "FeatureCollection",
  features: [
    {
      type: "Feature",
      properties: {
        name: "Strait of Hormuz — Chokepoint",
        nameFa: "تنگه هرمز — تنگ‌ترین نقطه",
        level: "critical",
        reason: "Primary chokepoint — ~33km wide, only ~3km navigable channel",
      },
      geometry: {
        type: "Polygon",
        coordinates: [[[55.3, 26.0], [55.3, 27.2], [56.8, 27.2], [56.8, 26.0], [55.3, 26.0]]],
      },
    },
    {
      type: "Feature",
      properties: {
        name: "Gulf of Oman — East Approach",
        nameFa: "دریای عمان — مسیر شرقی",
        level: "elevated",
        reason: "Critical shipping lane for Fujairah & East coast traffic",
      },
      geometry: {
        type: "Polygon",
        coordinates: [[[56.8, 24.0], [56.8, 26.2], [59.5, 26.2], [59.5, 24.0], [56.8, 24.0]]],
      },
    },
    {
      type: "Feature",
      properties: {
        name: "Northern Gulf — Bandar Abbas Approach",
        nameFa: "خلیج فارس شمالی — بندرعباس",
        level: "elevated",
        reason: "High naval activity zone near Bandar Abbas & Strait entry",
      },
      geometry: {
        type: "Polygon",
        coordinates: [[[54.5, 26.8], [54.5, 27.8], [56.5, 27.8], [56.5, 26.8], [54.5, 26.8]]],
      },
    },
    {
      type: "Feature",
      properties: {
        name: "Western Gulf — Kuwait / Iraq Approach",
        nameFa: "غرب خلیج فارس — کویت / عراق",
        level: "moderate",
        reason: "Shallow waters, confined shipping lanes, high tanker density",
      },
      geometry: {
        type: "Polygon",
        coordinates: [[[47.5, 29.5], [47.5, 31.0], [50.5, 31.0], [50.5, 29.5], [47.5, 29.5]]],
      },
    },
    {
      type: "Feature",
      properties: {
        name: "Central Gulf — Qatar / Bahrain",
        nameFa: "مرکز خلیج فارس — قطر / بحرین",
        level: "moderate",
        reason: "LNG export hub, busy tanker traffic, shallow reef areas",
      },
      geometry: {
        type: "Polygon",
        coordinates: [[[50.0, 25.0], [50.0, 27.0], [52.5, 27.0], [52.5, 25.0], [50.0, 25.0]]],
      },
    },
    {
      type: "Feature",
      properties: {
        name: "Arabian Sea — Southern Approach",
        nameFa: "عربی — مسیر جنوبی",
        level: "moderate",
        reason: "Open water approach; piracy & security monitoring",
      },
      geometry: {
        type: "Polygon",
        coordinates: [[[53.0, 23.5], [53.0, 25.2], [57.5, 25.2], [57.5, 23.5], [53.0, 23.5]]],
      },
    },
  ],
};
