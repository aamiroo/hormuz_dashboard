"use client";

import { useDashboardLive } from "@/components/providers/DashboardLiveProvider";

export function useNews() {
  const { snapshot, connected } = useDashboardLive();
  return {
    data: snapshot.news.length ? { data: snapshot.news, stale: snapshot.status.news !== "LIVE", source: snapshot.status.news === "LIVE" ? "live" as const : "cache" as const, fetchedAt: snapshot.generatedAt } : undefined,
    isLoading: !snapshot.news.length,
    isError: false,
    connected,
  };
}
