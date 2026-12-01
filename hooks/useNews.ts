"use client";

import { useDashboardLive } from "@/components/providers/DashboardLiveProvider";

export function useNews() {
  const { snapshot, connected } = useDashboardLive();
  const hasNews = snapshot.news.length > 0;
  const isConnected = connected;

  // Derive loading/error from news data availability and connection
  const isLoading = isConnected && !hasNews;
  const isError = !isConnected || (hasNews && snapshot.news.some((n) => !n.publishedAt));

  return {
    data: hasNews ? { data: snapshot.news, stale: snapshot.status.news !== "LIVE", source: snapshot.status.news === "LIVE" ? "live" as const : "cache" as const, fetchedAt: snapshot.generatedAt } : undefined,
    isLoading,
    isError,
    connected: isConnected,
  };
}