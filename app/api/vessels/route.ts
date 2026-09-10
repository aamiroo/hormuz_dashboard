import { NextResponse } from "next/server";
import { getDashboardSnapshot } from "@/lib/live-store";

export const dynamic = "force-dynamic";

export async function GET() {
  const snapshot = getDashboardSnapshot();
  return NextResponse.json({
    vessels: { data: snapshot.vessels, stale: snapshot.status.ais !== "LIVE", source: snapshot.status.ais === "LIVE" ? "live" : "cache", fetchedAt: snapshot.vessels.meta.updatedAt },
    events: { data: snapshot.events, stale: false, source: "live", fetchedAt: snapshot.generatedAt },
  });
}
