import type { KpiMetric, NewsItem, RiskContributor, RiskSnapshot, VesselCollection } from "./types";

/** Safely extract a numeric field from an optional KpiMetric. */
function safeNum(v: unknown, fallback = 0): number {
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
}

export function calculateRisk(input: { kpis: KpiMetric[]; vessels: VesselCollection; news: NewsItem[] }): RiskSnapshot {
  const brent = input.kpis.find((k) => k.id === "brent");
  const dxy = input.kpis.find((k) => k.id === "dxy");
  const traffic = Array.isArray(input.vessels?.features) ? input.vessels.features.length : 0;
  const critical = Array.isArray(input.news) ? input.news.filter((n) => n.importance === "critical").length : 0;
  const high = Array.isArray(input.news) ? input.news.filter((n) => n.importance === "high").length : 0;
  const security = Array.isArray(input.news) ? input.news.filter((n) => n.category === "Security" || n.category === "Geopolitics").length : 0;

  // Scores are bounded contributions, not forecasts. We deliberately keep the model transparent.
  const newsScore = Math.min(25, critical * 9 + high * 3);
  const shippingScore = Math.min(25, Math.round(Math.max(0, traffic - 20) / 5));
  const oilScore = Math.min(20, Math.round(Math.abs(safeNum(brent?.changePct)) * 3));
  const fxScore = Math.min(10, Math.round(Math.abs(safeNum(dxy?.changePct)) * 2));
  const geopoliticsScore = Math.min(20, Math.round(security * 1.5));

  const contributors: RiskContributor[] = [
    { label: "اخبار ژئوپلیتیک و امنیتی", score: geopoliticsScore },
    { label: "شدت و تراکم کشتیرانی", score: shippingScore },
    { label: "حرکت نفت برنت", score: oilScore },
    { label: "سیگنال شاخص دلار", score: fxScore },
    { label: "اهمیت اخبار فوری", score: newsScore },
  ];
  const rawScore = (geopoliticsScore + shippingScore + oilScore + fxScore + newsScore) * 0.95;
  const score = Number.isFinite(rawScore) ? Math.max(0, Math.min(100, Math.round(rawScore))) : 0;
  const level = score <= 20 ? "LOW" : score <= 40 ? "MODERATE" : score <= 60 ? "ELEVATED" : score <= 80 ? "HIGH" : "CRITICAL";
  return { score, level, updatedAt: new Date().toISOString(), contributors };
}
