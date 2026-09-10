"use client";

import { useDashboardLive } from "@/components/providers/DashboardLiveProvider";

export function usePrices() {
  const { snapshot, connected } = useDashboardLive();
  return {
    data: snapshot.kpis.length ? { kpis: { data: snapshot.kpis, stale: false, source: "live" as const, fetchedAt: snapshot.generatedAt }, series: { data: snapshot.priceSeries, stale: false, source: "live" as const, fetchedAt: snapshot.generatedAt } } : undefined,
    isLoading: !snapshot.kpis.length,
    isError: false,
    connected,
  };
}
