"use client";

import { useDashboardLive } from "@/components/providers/DashboardLiveProvider";

export function usePrices() {
  const { snapshot, connected, hasSnapshot } = useDashboardLive();
  const hasKpis = snapshot.kpis.length > 0;

  // Loading until we have received server data and at least one KPI is available.
  // Reconnecting after data exists is not an error state.
  const isLoading = !hasKpis && (!hasSnapshot || snapshot.status.market !== "DEGRADED");
  const isError = !hasKpis && hasSnapshot && snapshot.status.market === "DEGRADED";

  return {
    data: hasKpis
      ? {
          kpis: {
            data: snapshot.kpis,
            stale: snapshot.status.market !== "LIVE",
            source: snapshot.status.market === "LIVE" ? ("live" as const) : ("cache" as const),
            fetchedAt: snapshot.generatedAt,
          },
          series: {
            data: snapshot.priceSeries,
            stale: snapshot.status.market !== "LIVE",
            source: snapshot.status.market === "LIVE" ? ("live" as const) : ("cache" as const),
            fetchedAt: snapshot.generatedAt,
          },
        }
      : undefined,
    isLoading,
    isError,
    connected,
  };
}