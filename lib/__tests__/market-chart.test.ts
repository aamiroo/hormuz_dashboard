import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { buildDrawerChartPoints } from "../market-chart.ts";

describe("buildDrawerChartPoints", () => {
  it("maps series values for known metrics (preserves real movement, not zeros)", () => {
    const series = [
      { t: "2026-12-12T10:00:00.000Z", brent: 87.1, gold: 2400, btc: 100000, dxy: 104.2 },
      { t: "2026-12-12T10:05:00.000Z", brent: 87.9, gold: 2410, btc: 101500, dxy: 104.4 },
      { t: "2026-12-12T10:10:00.000Z", brent: 86.8, gold: 2395, btc: 99500, dxy: 104.1 },
    ];

    const points = buildDrawerChartPoints({
      metricId: "brent",
      series,
      range: "1W",
      updatedAt: "2026-12-12T10:10:00.000Z",
    });

    assert.deepEqual(points, [
      { date: "2026-12-12T10:00:00.000Z", value: 87.1 },
      { date: "2026-12-12T10:05:00.000Z", value: 87.9 },
      { date: "2026-12-12T10:10:00.000Z", value: 86.8 },
    ]);
    assert.notEqual(points[0]!.value, 0);
    assert.notEqual(new Set(points.map((p) => p.value)).size, 1);
  });

  it("uses gold series for gold_18k (same asset family) instead of empty sparkline", () => {
    const series = [
      { t: "2026-12-12T10:00:00.000Z", brent: 87.1, gold: 2400, btc: 100000, dxy: 104.2 },
      { t: "2026-12-12T10:05:00.000Z", brent: 87.9, gold: 2415, btc: 101500, dxy: 104.4 },
    ];

    const points = buildDrawerChartPoints({
      metricId: "gold_18k",
      series,
      sparkline: [],
      range: "1D",
      updatedAt: "2026-12-12T10:05:00.000Z",
    });

    assert.deepEqual(points.map((p) => p.value), [2400, 2415]);
  });

  it("falls back to sparkline for metrics without a series field", () => {
    const points = buildDrawerChartPoints({
      metricId: "usdt_irt",
      series: [],
      sparkline: [100, 101, 99],
      range: "1D",
      updatedAt: "2026-12-12T10:10:00.000Z",
    });

    assert.equal(points.length, 3);
    assert.deepEqual(points.map((p) => p.value), [100, 101, 99]);
    // synthetic timestamps should be ISO strings and ordered
    assert.ok(points.every((p) => !Number.isNaN(Date.parse(p.date))));
    assert.ok(Date.parse(points[0]!.date) < Date.parse(points[2]!.date));
    assert.equal(points[2]!.date, "2026-12-12T10:10:00.000Z");
  });

  it("returns empty array when there is not enough data to draw a line", () => {
    assert.deepEqual(buildDrawerChartPoints({ metricId: "brent", series: [], sparkline: [1], range: "1D" }), []);
    assert.deepEqual(buildDrawerChartPoints({ metricId: "usdt_irt", series: [], sparkline: [], range: "1D" }), []);
  });

  it("slices by selected range (1H=12, 1D=48, 1W=all)", () => {
    const series = Array.from({ length: 60 }, (_, i) => ({
      t: new Date(Date.UTC(2026, 11, 12, 0, i, 0)).toISOString(),
      brent: 80 + i,
      gold: 2000 + i,
      btc: 90000 + i,
      dxy: 100 + i / 10,
    }));

    const h1 = buildDrawerChartPoints({ metricId: "btc", series, range: "1H", updatedAt: series.at(-1)!.t });
    const d1 = buildDrawerChartPoints({ metricId: "btc", series, range: "1D", updatedAt: series.at(-1)!.t });
    const w1 = buildDrawerChartPoints({ metricId: "btc", series, range: "1W", updatedAt: series.at(-1)!.t });

    assert.equal(h1.length, 12);
    assert.equal(d1.length, 48);
    assert.equal(w1.length, 60);
    assert.equal(h1[0]!.value, 90000 + 48); // last 12 of 60
    assert.equal(h1.at(-1)!.value, 90000 + 59);
  });
});
