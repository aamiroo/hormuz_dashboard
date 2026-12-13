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
        <circle cx="16" cy="16" r="16" fill="#F7931A"/>
        <path fill="#fff" d="M22.9 14.1c.3-2.2-1.3-3.4-3.6-4.2l.7-2.9-1.8-.4-.7 2.8-1.4-.3.7-2.9-1.8-.4-.7 2.9-1.2-.3v0l-2.5-.6-.5 1.9s1.3.3 1.3.3c.7.2.9.7.8 1.1l-.8 3.4.1 0-.1 0-1.2 4.8c-.1.2-.3.6-.9.4 0 0-1.3-.3-1.3-.3l-.9 2.1 2.3.6 1.3.3-.8 3 1.8.4.7-2.9 1.4.4-.7 2.9 1.8.4.8-3c3.2.6 5.6.4 6.6-2.5.8-2.3 0-3.7-1.7-4.6 1.2-.3 2.1-1.1 2.4-2.8zm-4.2 6c-.6 2.3-4.5 1.1-5.8.8l1-4.1c1.3.3 5.4 1 4.8 3.3zm.6-6c-.5 2.1-3.8 1-4.8.8l.9-3.7c1.1.3 4.5.8 3.9 2.9z"/>
      </svg>
    );
  }
  if (id === "brent") {
    return (
      <svg viewBox="0 0 24 24" className={common} aria-hidden>
        <path fill="#121a20" stroke="#d2a04a" strokeWidth="1.2" d="M12 2.5c-2.8 3.2-6 7.2-6 10.7A6 6 0 0 0 12 19a6 6 0 0 0 6-5.8c0-3.5-3.2-7.5-6-10.7Z"/>
        <path fill="#d2a04a" d="M12 16.2a3.2 3.2 0 0 1-3.2-3.2c0-1.5 1.4-3.4 3.2-5.4 1.8 2 3.2 3.9 3.2 5.4a3.2 3.2 0 0 1-3.2 3.2Z" opacity=".9"/>
      </svg>
    );
  }
  if (id === "gold" || id === "gold_18k") {
    return (
      <svg viewBox="0 0 24 24" className={common} aria-hidden>
        <path fill="#d8b75a" d="M4 17.5 6.2 10h11.6L20 17.5H4Z"/>
        <path fill="#f0d77a" d="M6.2 10 7.8 6.5h8.4l1.6 3.5H6.2Z"/>
        <path fill="none" stroke="#8a6a22" strokeWidth="0.8" d="M4 17.5 6.2 10l1.6-3.5h8.4l1.6 3.5L20 17.5H4Z"/>
      </svg>
    );
  }
  if (id === "usdt_irt") {
    return (
      <svg viewBox="0 0 32 32" className={common} aria-hidden>
        <circle cx="16" cy="16" r="16" fill="#26A17B"/>
        <path fill="#fff" d="M17.9 17.1c-.1 0-.7 0-2 .0-1 0-1.8 0-2-.0-4-.2-7-.9-7-1.7 0-.8 3-1.5 7-1.7v2.7c.3 0 1 .1 2.1.1 1.3 0 1.9-.1 2-.1v-2.7c4 .2 7 .9 7 1.7 0 .8-3 1.5-7 1.7Zm0-3.7V11h5.6V7.3H8.4V11h5.6v2.4c-4.5.2-7.9 1.1-7.9 2.2 0 1.1 3.4 2 7.9 2.2v7.9h3.9v-7.9c4.5-.2 7.9-1.1 7.9-2.2 0-1.1-3.4-2-7.9-2.2Z"/>
      </svg>
    );
  }
  if (id === "dxy") {
    return (
      <svg viewBox="0 0 24 24" className={common} aria-hidden>
        <circle cx="12" cy="12" r="9.5" fill="#121a20" stroke="#7fb7a4" strokeWidth="1"/>
        <path fill="#7fb7a4" d="M12.6 6.2v1.1c1.5.2 2.6.9 2.8 2.4h-1.7c-.1-.6-.5-1-1.1-1.2v2.2c1.8.4 3 1 3 2.8 0 1.7-1.3 2.7-3 2.9v1.2h-1v-1.2c-1.7-.2-2.9-1-3.1-2.8h1.7c.1.8.7 1.3 1.4 1.5v-2.5c-1.6-.4-2.9-1-2.9-2.7 0-1.6 1.2-2.6 2.9-2.8V6.2h1Zm-1 3.6v-2.1c-.8.2-1.2.7-1.2 1.2 0 .5.4.8 1.2 1Zm1 2.1v2.3c.8-.2 1.3-.7 1.3-1.3 0-.6-.5-.9-1.3-1Z"/>
      </svg>
    );
  }
  if (id === "hormuz_traffic") {
    return (
      <svg viewBox="0 0 24 24" className={common} aria-hidden>
        <circle cx="12" cy="12" r="9.5" fill="#121a20" stroke="#ff6b76" strokeWidth="1"/>
        <path fill="none" stroke="#ff6b76" strokeWidth="1" d="M12 4v16M4 12h16" opacity=".5"/>
        <circle cx="12" cy="12" r="2.2" fill="#ff6b76"/>
        <path fill="none" stroke="#ff6b76" strokeWidth="1" d="M12 7a5 5 0 0 1 5 5" />
      </svg>
    );
  }
  return <Coins className={common} />;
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
