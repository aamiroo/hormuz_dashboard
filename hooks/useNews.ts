"use client";

import { useDashboardNews } from "@/components/providers/DashboardLiveProvider";

export function useNews() {
  const { news, generatedAt, newsStatus, connected, hasSnapshot } = useDashboardNews();
  const hasNews = news.length > 0;

  // Loading while waiting for first snapshot/data. If news feed is degraded and still empty, show error.
  const isLoading = !hasNews && (!hasSnapshot || newsStatus !== "DEGRADED");
  const isError = !hasNews && hasSnapshot && newsStatus === "DEGRADED";

  return {
    data: hasNews ? { data: news, stale: newsStatus !== "LIVE", source: newsStatus === "LIVE" ? "live" as const : "cache" as const, fetchedAt: generatedAt } : undefined,
    isLoading,
    isError,
    connected,
  };
}