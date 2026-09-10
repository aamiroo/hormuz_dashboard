import { NextResponse } from "next/server";
import { getDashboardSnapshot } from "@/lib/live-store";

export const dynamic = "force-dynamic";

export async function GET() {
  const snapshot = getDashboardSnapshot();
  return NextResponse.json({
    kpis: { data: snapshot.kpis, stale: snapshot.status.market !== "LIVE", source: snapshot.status.market === "LIVE" ? "live" : "cache", fetchedAt: snapshot.generatedAt },
    series: { data: snapshot.priceSeries, stale: snapshot.status.market !== "LIVE", source: snapshot.status.market === "LIVE" ? "live" : "cache", fetchedAt: snapshot.generatedAt },
  });
}
