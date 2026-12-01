"use client";

import { useDashboardLive } from "@/components/providers/DashboardLiveProvider";
import { useRef, useState } from "react";

export function useVessels() {
  const { snapshot, connected } = useDashboardLive();
  const countRef = useRef(0);

  const vesselsMeta = snapshot.vessels.meta;
  const hasValidData = vesselsMeta.updatedAt !== "1970-01-01T00:00:00.000Z";

  // Derive loading/error from connection and data state
  const isConnected = connected;
  const isLoading = isConnected && !hasValidData;
  const isError = !isConnected || (hasValidData && vesselsMeta.updatedAt === null);

  if (snapshot.vessels.features.length !== countRef.current) {
    console.log(`[USE-VESSELS] state before: ${countRef.current}`);
    console.log(`[USE-VESSELS] state after: ${snapshot.vessels.features.length} (updatedAt=${vesselsMeta.updatedAt})`);
    countRef.current = snapshot.vessels.features.length;
  }

  return {
    data: hasValidData
      ? { vessels: { data: snapshot.vessels, stale: snapshot.status.ais !== "LIVE", source: snapshot.status.ais === "LIVE" ? "live" as const : "cache" as const, fetchedAt: vesselsMeta.updatedAt }, events: { data: snapshot.events, stale: false, source: "live" as const, fetchedAt: snapshot.generatedAt } }
      : undefined,
    isLoading,
    isError,
    connected: isConnected,
  };
}