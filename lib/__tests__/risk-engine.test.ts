import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { calculateRisk } from "../risk-engine.ts";
import type { KpiMetric, NewsItem, VesselCollection } from "../types.ts";

function makeKpi(overrides: Partial<KpiMetric> = {}): KpiMetric {
  return {
    id: "brent",
    labelFa: "test",
    value: 80,
    unit: "$",
    changePct: 1.5,
    direction: "up",
    updatedAt: new Date().toISOString(),
    ...overrides,
  };
}

function makeVessels(count: number): VesselCollection {
  return {
    type: "FeatureCollection",
    features: Array.from({ length: count }, (_, i) => ({
      type: "Feature" as const,
      geometry: { type: "Point" as const, coordinates: [56, 26] },
      properties: { mmsi: `40000000${i}`, name: `V${i}`, vesselType: "oil_tanker" as const, speedKnots: 10, headingDeg: 90 },
    })),
    meta: { count, updatedAt: new Date().toISOString(), source: "aisstream" as const },
  };
}

function makeNews(count: number, importance: NewsItem["importance"] = "medium"): NewsItem[] {
  return Array.from({ length: count }, (_, i) => ({
    id: `n${i}`,
    titleFa: `test news ${i}`,
    sourceFa: "test",
    url: `https://example.com/${i}`,
    publishedAt: new Date().toISOString(),
    category: "Security" as const,
    importance,
  }));
}

describe("calculateRisk", () => {
  it("normal input produces valid score", () => {
    const risk = calculateRisk({
      kpis: [makeKpi({ id: "brent", changePct: 2 }), makeKpi({ id: "dxy", changePct: -1 })],
      vessels: makeVessels(50),
      news: makeNews(5, "high"),
    });
    assert.ok(typeof risk.score === "number", "score must be a number");
    assert.ok(Number.isFinite(risk.score), "score must be finite");
    assert.ok(risk.score >= 0 && risk.score <= 100, "score must be in [0,100]");
    assert.ok(["LOW", "MODERATE", "ELEVATED", "HIGH", "CRITICAL"].includes(risk.level));
    assert.ok(Array.isArray(risk.contributors));
    assert.ok(typeof risk.updatedAt === "string");
  });

  it("missing input does not crash", () => {
    const risk = calculateRisk({
      kpis: [],
      vessels: { type: "FeatureCollection", features: [], meta: { count: 0, updatedAt: new Date().toISOString(), source: "cache" } },
      news: [],
    });
    assert.equal(risk.score, 0);
    assert.equal(risk.level, "LOW");
  });

  it("undefined vessels.features does not crash", () => {
    const risk = calculateRisk({
      kpis: [],
      vessels: { type: "FeatureCollection", features: undefined as unknown as [], meta: { count: 0, updatedAt: new Date().toISOString(), source: "cache" } },
      news: [],
    });
    assert.equal(risk.score, 0);
  });

  it("undefined news does not crash", () => {
    const risk = calculateRisk({
      kpis: [],
      vessels: makeVessels(10),
      news: undefined as unknown as [],
    });
    assert.ok(Number.isFinite(risk.score));
  });

  it("NaN changePct in KPI does not crash", () => {
    const risk = calculateRisk({
      kpis: [makeKpi({ id: "brent", changePct: NaN }), makeKpi({ id: "dxy", changePct: Infinity })],
      vessels: makeVessels(30),
      news: makeNews(3),
    });
    assert.ok(Number.isFinite(risk.score));
    assert.ok(risk.score >= 0 && risk.score <= 100);
  });

  it("extreme values produce clamped score", () => {
    const risk = calculateRisk({
      kpis: [makeKpi({ id: "brent", changePct: 999999 }), makeKpi({ id: "dxy", changePct: -999999 })],
      vessels: makeVessels(10000),
      news: makeNews(200, "critical"),
    });
    assert.ok(risk.score <= 100);
    assert.ok(risk.score >= 0);
  });

  it("critical news increases score more than medium", () => {
    const low = calculateRisk({ kpis: [], vessels: makeVessels(10), news: makeNews(5, "medium") });
    const high = calculateRisk({ kpis: [], vessels: makeVessels(10), news: makeNews(5, "critical") });
    assert.ok(high.score >= low.score, `critical (${high.score}) should be >= medium (${low.score})`);
  });
});
