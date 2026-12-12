"use client";

import { useDashboardMarket } from "@/components/providers/DashboardLiveProvider";

export function usePrices() {
  const { kpis, priceSeries, generatedAt, marketStatus, connected, hasSnapshot } = useDashboardMarket();
  const hasKpis = kpis.length > 0;

  // Loading until we have received server data and at least one KPI is available.
  // Reconnecting after data exists is not an error state.
  const isLoading = !hasKpis && (!hasSnapshot || marketStatus !== "DEGRADED");
  const isError = !hasKpis && hasSnapshot && marketStatus === "DEGRADED";

  return {
    data: hasKpis
      ? {
          kpis: {
            data: kpis,
            stale: marketStatus !== "LIVE",
            source: marketStatus === "LIVE" ? ("live" as const) : ("cache" as const),
            fetchedAt: generatedAt,
          },
          series: {
            data: priceSeries,
            stale: marketStatus !== "LIVE",
            source: marketStatus === "LIVE" ? ("live" as const) : ("cache" as const),
            fetchedAt: generatedAt,
          },
        }
      : undefined,
    isLoading,
    isError,
    connected,
  };
}