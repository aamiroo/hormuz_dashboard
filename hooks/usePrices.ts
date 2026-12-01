"use client";

import { useDashboardLive } from "@/components/providers/DashboardLiveProvider";

export function usePrices() {
  const { snapshot, connected } = useDashboardLive();
  const hasKpis = snapshot.kpis.length > 0;

  // Derive loading/error from KPI data availability and connection
  const isConnected = connected;
  const isLoading = isConnected && !hasKpis;
  const isError = !isConnected || (hasKpis && snapshot.kpis.some((k) => !k.value));

  return {
    data: hasKpis
      ? { kpis: { data: snapshot.kpis, stale: false, source: "live" as const, fetchedAt: snapshot.generatedAt }, series: { data: snapshot.priceSeries, stale: false, source: "live" as const, fetchedAt: snapshot.generatedAt } }
      : undefined,
    isLoading,
    isError,
    connected: isConnected,
  };
}