"use client";

import { useDashboardLive } from "@/components/providers/DashboardLiveProvider";
import { useRef } from "react";

export function useVessels() {
  const { snapshot, connected } = useDashboardLive();
  const countRef = useRef(0);
  const prevFeatures = snapshot.vessels.features.length;
  if (prevFeatures !== countRef.current) {
    console.log(`[USE-VESSELS] state before: ${countRef.current}`);
    console.log(`[USE-VESSELS] state after: ${prevFeatures} (updatedAt=${snapshot.vessels.meta.updatedAt})`);
    countRef.current = prevFeatures;
  }
  return {
    data: snapshot.vessels.meta.updatedAt !== "1970-01-01T00:00:00.000Z" ? { vessels: { data: snapshot.vessels, stale: snapshot.status.ais !== "LIVE", source: snapshot.status.ais === "LIVE" ? "live" as const : "cache" as const, fetchedAt: snapshot.vessels.meta.updatedAt }, events: { data: snapshot.events, stale: false, source: "live" as const, fetchedAt: snapshot.generatedAt } } : undefined,
    isLoading: false,
    isError: false,
    connected,
  };
}
