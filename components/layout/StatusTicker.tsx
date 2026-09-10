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
  return new Intl.DateTimeFormat(locale === "fa" ? "fa-IR" : "en-US", { hour: "2-digit", minute: "2-digit" }).format(new Date(iso));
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
    <div className="status-ticker" data-export-ignore="true">
      <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-16 bg-gradient-to-l from-bg to-transparent" />
      <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-16 bg-gradient-to-r from-bg to-transparent" />

      <div className="flex flex-wrap items-center gap-2 px-3 sm:flex-nowrap sm:gap-4 sm:px-4">
        {/* Services row */}
        <div className="service-row flex items-center gap-1.5 shrink-0 sm:gap-4">
          {services.map((s) => (
            <div
              key={s.key}
              className="flex items-center justify-center gap-1.5 whitespace-nowrap text-[10px] sm:text-[11px]"
            >
              <Dot stale={s.stale} ok={s.ok} />
              <span className="font-medium text-muted/80">
                {s.key === "WS" ? "WS" : t(s.key)}
              </span>
              <span className="service-time font-mono text-muted" dir="ltr">
                {fmtTime(s.ts, locale)}
              </span>
            </div>
          ))}
        </div>

        <span className="mx-1.5 h-4 w-px shrink-0 bg-border/50 sm:mx-2 hidden sm:inline-block" />

        {/* Live kpi scrolling strip */}
        <div className="ticker-marquee-wrapper">
          <div className="ticker-marquee">
            {[...kpiItems, ...kpiItems].map((k, i) => (
              <span key={i} className="inline-flex items-center gap-1 whitespace-nowrap px-3">
                <span className="text-muted/70 text-[10px]">{k.label}</span>
                <span className="font-mono text-[11px] font-semibold text-ink tabular-nums" dir="ltr">
                  {k.value}
                </span>
                <span className="text-muted/50 text-[9px]">{k.unit}</span>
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

        <span className="mx-1.5 h-4 w-px shrink-0 bg-border/50 sm:mx-2 hidden sm:inline-block" />

        {/* Risk badge */}
        <div className="risk-badge flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 text-[10px] sm:text-[11px]">
          <span className="text-[10px] text-muted/70">{t("status.risk")}</span>
          <span
            className={cn(
              "rounded-full px-2 py-0.5 font-mono text-[10px] font-bold tabular-nums",
              riskScore <= 40
                ? "bg-up/10 text-up"
                : riskScore <= 70
                  ? "bg-oil/10 text-oil"
                  : "bg-down/10 text-down",
            )}
            dir="ltr"
          >
            {riskScore}
          </span>
          <span className="text-[9px] text-muted/50">{riskLevel}</span>
        </div>
      </div>
    </div>
  );
}
