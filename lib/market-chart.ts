import type { PricePoint } from "./types";

const SERIES_MAP: Record<string, (p: PricePoint) => number> = {
  brent: (p) => p.brent,
  gold: (p) => p.gold,
  gold_18k: (p) => p.gold,
  btc: (p) => p.btc,
  dxy: (p) => p.dxy,
};

export type DrawerChartRange = "1H" | "1D" | "1W";

export function buildDrawerChartPoints(input: {
  metricId: string;
  series: PricePoint[];
  sparkline?: number[];
  updatedAt?: string;
  range: DrawerChartRange;
}): { date: string; value: number }[] {
  const extractor = SERIES_MAP[input.metricId];
  const raw: { date?: string; value: number }[] = extractor
    ? input.series.map((p) => ({ date: p.t, value: Number(extractor(p)) }))
    : (input.sparkline ?? []).map((value) => ({ value: Number(value) }));

  const values = raw.filter((point) => Number.isFinite(point.value));
  if (values.length === 0) return [];

  const sliced = values.slice(-(input.range === "1H" ? 12 : input.range === "1D" ? 48 : values.length));
  const fallbackStepMs = 5 * 60 * 1000;
  const fallbackEnd = Date.parse(input.updatedAt ?? "");
  const fallbackEndMs = Number.isFinite(fallbackEnd) ? fallbackEnd : 0;

  return sliced.length > 1
    ? sliced.map((point, i) => ({
        date: point.date ?? new Date(fallbackEndMs - (sliced.length - 1 - i) * fallbackStepMs).toISOString(),
        value: point.value,
      }))
    : [];
}
