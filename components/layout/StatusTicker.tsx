"use client";

import { useDashboardLive } from "@/components/providers/DashboardLiveProvider";
import { useLocale } from "@/lib/i18n";
import { cn } from "@/lib/utils";

function Dot({ stale, ok }: { stale: boolean; ok: boolean }) {
  return (
    <span
      className={cn(
        "inline-block h-1.5 w-1.5 shrink-0 rounded-full",
        !ok ? "bg-down animate-pulse" : stale ? "bg-oil" : "bg-up",
      )}
    />
  );
}

function fmtTime(iso?: string, locale: "fa" | "en" = "fa") {
  if (!iso) return "—";
  // Use Intl.DateTimeFormat with explicit locale to avoid SSR mismatch
  try {
    return new Intl.DateTimeFormat(locale === "fa" ? "fa-IR" : "en-US", {
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date(iso));
  } catch {
    return "—";
  }
}

export function StatusTicker() {
  const live = useDashboardLive();
  const { risk, kpis, vessels, generatedAt } = live.snapshot;
  const { t, locale, dir } = useLocale();

  const services = [
    { key: "status.market", stale: live.snapshot.status.market !== "LIVE", ok: live.snapshot.status.market !== "OFFLINE", ts: kpis[0]?.updatedAt },
    { key: "status.ais", stale: live.snapshot.status.ais !== "LIVE", ok: live.snapshot.status.ais !== "OFFLINE", ts: vessels.meta.updatedAt },
    { key: "status.news", stale: live.snapshot.status.news !== "LIVE", ok: live.snapshot.status.news !== "OFFLINE", ts: generatedAt },
    { key: "status.risk", stale: live.snapshot.status.risk !== "LIVE", ok: live.snapshot.status.risk !== "OFFLINE", ts: risk.updatedAt },
    { key: "WS", stale: !live.connected, ok: live.connected, ts: generatedAt },
  ];

  const kpiItems = kpis.slice(0, 6).map((k) => ({
    label: t(`kpi.${k.id}`),
    value: k.value.toLocaleString("en-US", { maximumFractionDigits: 2 }),
    unit: k.unit,
    dir: k.direction,
  }));

  const riskScore = risk.score;
  const riskLevel = risk.level;

  return (
    <div className="status-ticker" data-export-ignore="true" dir={dir}>
      <div className="flex flex-wrap items-center gap-2 px-3 sm:flex-nowrap sm:gap-4 sm:px-5">
        {/* Services row */}
        <div className="service-row flex items-center gap-3 shrink-0 sm:gap-5">
          {services.map((s) => (
            <div
              key={s.key}
              className="flex items-center justify-center gap-1.5 whitespace-nowrap text-[10.5px]"
            >
              <Dot stale={s.stale} ok={s.ok} />
              <span className="font-semibold text-muted">
                {s.key === "WS" ? "WS" : t(s.key)}
              </span>
              <span className="service-time font-mono text-[10px] text-muted-light" dir="ltr">
                {fmtTime(s.ts, locale)}
              </span>
            </div>
          ))}
        </div>

        <span className="mx-1 h-4 w-px shrink-0 bg-border sm:mx-2 hidden sm:inline-block" />

        {/* Live kpi scrolling strip */}
        <div className="ticker-marquee-wrapper">
          <div className="ticker-marquee">
            {[...kpiItems, ...kpiItems].map((k, i) => (
              <span key={i} className="inline-flex items-center gap-1 whitespace-nowrap px-3">
                <span className="text-muted text-[10.5px]">{k.label}</span>
                <span className="font-mono text-[11px] font-semibold text-ink tabular-nums" dir="ltr">
                  {k.value}
                </span>
                <span className="text-muted-light text-[9.5px]">{k.unit}</span>
                <span
                  className={cn(
                    "font-mono text-[10px] font-bold",
                    k.dir === "up" ? "text-up" : k.dir === "down" ? "text-down" : "text-muted",
                  )}
                  dir="ltr"
                >
                  {k.dir === "up" ? "▲" : k.dir === "down" ? "▼" : "—"}
                </span>
              </span>
            ))}
          </div>
        </div>

        <span className="mx-1 h-4 w-px shrink-0 bg-border sm:mx-2 hidden sm:inline-block" />

        {/* Risk badge */}
        <div className="risk-badge flex items-center justify-center gap-2 whitespace-nowrap shrink-0 text-[10.5px]">
          <span className="font-semibold text-muted">{t("status.risk")}</span>
          <span
            className={cn(
              "rounded-md px-2 py-0.5 font-mono text-[10.5px] font-bold tabular-nums ring-1 ring-inset",
              riskScore <= 40
                ? "bg-positive-soft text-up ring-positive/25"
                : riskScore <= 70
                  ? "bg-warning-soft text-oil ring-oil/25"
                  : "bg-negative-soft text-down ring-negative/25",
            )}
            dir="ltr"
          >
            {riskScore}
          </span>
          <span className="text-[9.5px] text-muted-light">{riskLevel}</span>
        </div>
      </div>
    </div>
  );
}