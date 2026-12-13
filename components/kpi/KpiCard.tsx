import { useEffect, useRef, useState } from "react";
import { ArrowDownRight, ArrowUpRight, Minus, Droplets, DollarSign, Coins, TrendingUp } from "lucide-react";
import type { KpiMetric } from "@/lib/types";
import { cn, formatNumber, formatSignedPct } from "@/lib/utils";
import { useLocale } from "@/lib/i18n";

function AssetMark({ id }: { id: string }) {
  const common = "h-5 w-5 shrink-0";
  if (id === "btc") {
    return (
      <svg viewBox="0 0 32 32" className={common} aria-hidden>
        <circle cx="16" cy="16" r="15" fill="#1b1d1f" stroke="#b8844a" strokeWidth="1"/>
        <path fill="#d49a5a" d="M22.9 14.1c.3-2.2-1.3-3.4-3.6-4.2l.7-2.9-1.8-.4-.7 2.8-1.4-.3.7-2.9-1.8-.4-.7 2.9-1.2-.3v0l-2.5-.6-.5 1.9s1.3.3 1.3.3c.7.2.9.7.8 1.1l-.8 3.4.1 0-.1 0-1.2 4.8c-.1.2-.3.6-.9.4 0 0-1.3-.3-1.3-.3l-.9 2.1 2.3.6 1.3.3-.8 3 1.8.4.7-2.9 1.4.4-.7 2.9 1.8.4.8-3c3.2.6 5.6.4 6.6-2.5.8-2.3 0-3.7-1.7-4.6 1.2-.3 2.1-1.1 2.4-2.8zm-4.2 6c-.6 2.3-4.5 1.1-5.8.8l1-4.1c1.3.3 5.4 1 4.8 3.3zm.6-6c-.5 2.1-3.8 1-4.8.8l.9-3.7c1.1.3 4.5.8 3.9 2.9z"/>
      </svg>
    );
  }
  if (id === "brent") {
    return (
      <svg viewBox="0 0 24 24" className={common} aria-hidden>
        <circle cx="12" cy="12" r="9.5" fill="#1b1d1f" stroke="#8a8f93" strokeWidth="1"/>
        <path fill="none" stroke="#c49a58" strokeWidth="1.1" d="M12 5.2c-2.1 2.5-4.2 5.2-4.2 7.7A4.2 4.2 0 0 0 12 17a4.2 4.2 0 0 0 4.2-4.1c0-2.5-2.1-5.2-4.2-7.7Z"/>
        <path fill="#c49a58" d="M12 14.8a2.1 2.1 0 0 1-2.1-2.1c0-1 .9-2.2 2.1-3.6 1.2 1.4 2.1 2.6 2.1 3.6a2.1 2.1 0 0 1-2.1 2.1Z" opacity=".85"/>
      </svg>
    );
  }
  if (id === "gold" || id === "gold_18k") {
    return (
      <svg viewBox="0 0 24 24" className={common} aria-hidden>
        <circle cx="12" cy="12" r="9.5" fill="#1b1d1f" stroke="#8a8f93" strokeWidth="1"/>
        <path fill="#c9aa62" d="M6.2 15.8 7.8 10h8.4l1.6 5.8H6.2Z" opacity=".92"/>
        <path fill="#ddc07a" d="M7.8 10l1.2-2.6h6l1.2 2.6H7.8Z" opacity=".9"/>
        <path fill="none" stroke="#a88a52" strokeWidth="0.7" d="M6.2 15.8 7.8 10l1.2-2.6h6l1.2 2.6 1.6 5.8H6.2Z"/>
      </svg>
    );
  }
  if (id === "usdt_irt") {
    return (
      <svg viewBox="0 0 32 32" className={common} aria-hidden>
        <circle cx="16" cy="16" r="15" fill="#1b1d1f" stroke="#5f9f8a" strokeWidth="1"/>
        <path fill="#6fb39a" d="M17.9 17.1c-.1 0-.7 0-2 .0-1 0-1.8 0-2-.0-4-.2-7-.9-7-1.7 0-.8 3-1.5 7-1.7v2.7c.3 0 1 .1 2.1.1 1.3 0 1.9-.1 2-.1v-2.7c4 .2 7 .9 7 1.7 0 .8-3 1.5-7 1.7Zm0-3.7V11h5.6V7.3H8.4V11h5.6v2.4c-4.5.2-7.9 1.1-7.9 2.2 0 1.1 3.4 2 7.9 2.2v7.9h3.9v-7.9c4.5-.2 7.9-1.1 7.9-2.2 0-1.1-3.4-2-7.9-2.2Z"/>
      </svg>
    );
  }
  if (id === "dxy") {
    return (
      <svg viewBox="0 0 24 24" className={common} aria-hidden>
        <circle cx="12" cy="12" r="9.5" fill="#1b1d1f" stroke="#8a8f93" strokeWidth="1"/>
        <path fill="#c8ccce" d="M12.6 6.2v1.1c1.5.2 2.6.9 2.8 2.4h-1.7c-.1-.6-.5-1-1.1-1.2v2.2c1.8.4 3 1 3 2.8 0 1.7-1.3 2.7-3 2.9v1.2h-1v-1.2c-1.7-.2-2.9-1-3.1-2.8h1.7c.1.8.7 1.3 1.4 1.5v-2.5c-1.6-.4-2.9-1-2.9-2.7 0-1.6 1.2-2.6 2.9-2.8V6.2h1Zm-1 3.6v-2.1c-.8.2-1.2.7-1.2 1.2 0 .5.4.8 1.2 1Zm1 2.1v2.3c.8-.2 1.3-.7 1.3-1.3 0-.6-.5-.9-1.3-1Z"/>
      </svg>
    );
  }
  if (id === "hormuz_traffic") {
    return (
      <svg viewBox="0 0 24 24" className={common} aria-hidden>
        <circle cx="12" cy="12" r="9.5" fill="#1b1d1f" stroke="#c86a74" strokeWidth="1"/>
        <path fill="none" stroke="#c86a74" strokeWidth="1" d="M12 4.5v15M4.5 12h15" opacity=".45"/>
        <circle cx="12" cy="12" r="2.1" fill="#d46a74"/>
        <path fill="none" stroke="#d46a74" strokeWidth="1" d="M12 7.2a4.8 4.8 0 0 1 4.8 4.8" />
      </svg>
    );
  }
  return <Coins className={common + " text-muted"} />;
}

function Sparkline({ data }: { data: number[] }) {
  if (data.length < 2) return null;
  const min = Math.min(...data);
  const max = Math.max(...data);
  const range = max - min || 1;
  const pts = data.map((v, i) => {
    const x = (i / (data.length - 1)) * 100;
    const y = 20 - ((v - min) / range) * 18 - 1;
    return `${x},${y}`;
  });
  const polyline = pts.join(" ");
  const polygon = `0,20 ${polyline} 100,20`;

  return (
    <svg viewBox="0 0 100 20" className="mt-auto h-5 w-full pt-2" preserveAspectRatio="none" aria-hidden>
      <polyline fill="none" stroke="var(--accent)" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" points={polyline} opacity="0.9" />
      <polygon fill="var(--accent)" points={polygon} opacity="0.08" />
    </svg>
  );
}

export function KpiCard({ metric, interactive = false }: { metric: KpiMetric; interactive?: boolean }) {
  const { t } = useLocale();
  const DirIcon = metric.direction === "up" ? ArrowUpRight : metric.direction === "down" ? ArrowDownRight : Minus;
  const dirColor =
    metric.direction === "up"
      ? "text-positive"
      : metric.direction === "down"
        ? "text-negative"
        : "text-muted";

  const [flash, setFlash] = useState(false);
  const prevVal = useRef(metric.value);
  useEffect(() => {
    if (prevVal.current !== metric.value) {
      setFlash(true);
      prevVal.current = metric.value;
      const timer = setTimeout(() => setFlash(false), 400);
      return () => clearTimeout(timer);
    }
  }, [metric.value]);

  return (
    <div
      className={cn(
        "card-enter relative flex h-full min-h-[108px] flex-col overflow-hidden rounded-[8px] border border-border bg-surface p-4",
        "sm:min-h-[128px]",
        interactive && "cursor-pointer transition-colors duration-150 hover:border-[color:color-mix(in_srgb,var(--accent)_35%,var(--border))] hover:bg-surface-2",
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2 min-w-0">
          <AssetMark id={metric.id} />
          <span className="text-[11px] font-medium leading-4 text-muted truncate">
            {t(`kpi.${metric.id}`)}
          </span>
        </div>
        <span
          className="shrink-0 rounded-[2px] border border-border-subtle bg-surface-2 px-1.5 py-1 font-mono text-[10px] font-medium leading-none text-muted-light"
          dir="ltr"
        >
          {metric.unit}
        </span>
      </div>
      <div className="mt-3 h-px bg-gradient-to-r from-[color:color-mix(in_srgb,var(--accent)_35%,transparent)] via-border-subtle to-transparent" />

      <div className="mt-3 flex min-w-0 items-baseline gap-2">
        <span
          className={cn(
            "max-w-full overflow-hidden whitespace-nowrap font-mono text-[24px] font-medium leading-none tabular-nums text-ink sm:text-[28px]",
            flash && "text-accent",
          )}
          dir="ltr"
        >
          {formatNumber(metric.value)}
        </span>
      </div>

      <div className="mt-3 flex items-center justify-between gap-2">
        <span className={cn("inline-flex items-center gap-1 font-mono text-[11px] font-medium tabular-nums", dirColor)} dir="ltr">
          <DirIcon className="h-3.5 w-3.5" />
          {formatSignedPct(metric.changePct)}
        </span>
      </div>

      {metric.bestBid != null && metric.bestAsk != null && (
        <div className="mt-2 flex items-center gap-2 font-mono text-[10px] text-muted-light" dir="ltr">
          <span>Bid {formatNumber(metric.bestBid)}</span>
          <span className="text-border">/</span>
          <span>Ask {formatNumber(metric.bestAsk)}</span>
        </div>
      )}

      {metric.sparkline && metric.sparkline.length > 1 && <Sparkline data={metric.sparkline} />}
    </div>
  );
}
