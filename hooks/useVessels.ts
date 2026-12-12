"use client";

import { useEffect, useRef } from "react";
import { useDashboardVessels } from "@/components/providers/DashboardLiveProvider";

export function useVessels() {
  const { vessels, events, generatedAt, aisStatus, connected } = useDashboardVessels();
  const countRef = useRef(0);

  const vesselsMeta = vessels.meta;
  const hasValidData = vesselsMeta.updatedAt !== "1970-01-01T00:00:00.000Z";

  // Derive loading/error from connection and data state
  const isConnected = connected;
  const isLoading = isConnected && !hasValidData;
  const isError = !isConnected || (hasValidData && vesselsMeta.updatedAt === null);

  useEffect(() => {
    const nextCount = vessels.features.length;
    if (nextCount !== countRef.current) {
      console.log(`[USE-VESSELS] state before: ${countRef.current}`);
      console.log(`[USE-VESSELS] state after: ${nextCount} (updatedAt=${vesselsMeta.updatedAt})`);
      countRef.current = nextCount;
    }
  }, [vessels.features.length, vesselsMeta.updatedAt]);

  return {
    data: hasValidData
      ? { vessels: { data: vessels, stale: aisStatus !== "LIVE", source: aisStatus === "LIVE" ? "live" as const : "cache" as const, fetchedAt: vesselsMeta.updatedAt }, events: { data: events, stale: false, source: "live" as const, fetchedAt: generatedAt } }
      : undefined,
    isLoading,
    isError,
    connected: isConnected,
  };
}