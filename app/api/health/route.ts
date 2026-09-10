import { NextResponse } from "next/server";
import { getDashboardSnapshot } from "@/lib/live-store";

export const dynamic = "force-dynamic";

export async function GET() {
  const snapshot = getDashboardSnapshot();
  const status = snapshot.status;
  const services: Array<"LIVE" | "DEGRADED" | "OFFLINE"> = [status.market, status.ais, status.news, status.risk];
  const liveCount = services.filter((x) => x === "LIVE").length;
  const ok = liveCount > 0; // backward-compatible: at least one service live
  const health = liveCount === services.length ? "healthy"
    : liveCount > 0 ? "degraded"
    : "unhealthy";
  return NextResponse.json({
    ok,
    health,
    services: {
      market: status.market,
      ais: status.ais,
      news: status.news,
      risk: status.risk,
      websocket: status.websocket,
    },
    updatedAt: status.updatedAt,
  }, { status: ok ? 200 : 503 });
}
