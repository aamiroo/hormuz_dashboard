import { NextResponse } from "next/server";
import { getDashboardSnapshot } from "@/lib/live-store";

export const dynamic = "force-dynamic";

export async function GET() {
  const snapshot = getDashboardSnapshot();
  return NextResponse.json({
    data: snapshot.news,
    stale: snapshot.status.news !== "LIVE",
    source: snapshot.status.news === "LIVE" ? "live" : "cache",
    fetchedAt: snapshot.generatedAt,
  });
}
