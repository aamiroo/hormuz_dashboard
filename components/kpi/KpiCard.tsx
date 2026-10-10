import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowDownRight, ArrowUpRight, Minus } from "lucide-react";
import type { KpiMetric } from "@/lib/types";
import { cn, formatNumber, formatSignedPct } from "@/lib/utils";
import { useLocale } from "@/lib/i18n";

const ACCENT_GRADIENT: Record<KpiMetric["id"], string> = {
  brent: "from-amber-500 to-orange-400",
  gold: "from-yellow-500 to-amber-400",
  gold_18k: "from-yellow-500 to-amber-400",
  btc: "from-orange-500 to-yellow-400",
  usdt_irt: "from-emerald-500 to-teal-400",
  dxy: "from-cyan-500 to-teal-400",
  hormuz_traffic: "from-sky-500 to-blue-400",
};

const ACCENT_COLOR: Record<KpiMetric["id"], string> = {
  brent: "#f59e0b",
  gold: "#eab308",
  gold_18k: "#eab308",
  btc: "#f7931a",
  usdt_irt: "#10b981",
  dxy: "#06b6d4",
  hormuz_traffic: "#0ea5e9",
};

function Sparkline({ data, id }: { data: number[]; id: string }) {
  const { polyline, polygon } = useMemo(() => {
    const min = Math.min(...data);
    const max = Math.max(...data);
    const range = max - min || 1;
    const pts = data.map((v, i) => {
      const x = (i / (data.length - 1)) * 100;
      const y = 20 - ((v - min) / range) * 20;
      return `${x},${y}`;
    });
    return { polyline: pts.join(" "), polygon: `0,20 ${pts.join(" ")} 100,20` };
  }, [data, id]);
  const color = ACCENT_COLOR[id as KpiMetric["id"]] ?? "var(--accent)";

  return (
    <svg viewBox="0 0 100 20" className="mt-auto h-5 w-full pt-2" preserveAspectRatio="none" aria-hidden>
      <defs>
        <linearGradient id={`spark-${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.20" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      <polyline fill="none" stroke={color} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" points={polyline} />
      <polygon fill={`url(#spark-${id})`} points={polygon} />
    </svg>
  );
}

export function KpiCard({ metric, interactive = false }: { metric: KpiMetric; interactive?: boolean }) {
  const { t } = useLocale();
  const DirIcon = metric.direction === "up" ? ArrowUpRight : metric.direction === "down" ? ArrowDownRight : Minus;
  const dirColor =
    metric.direction === "up"
      ? "text-up bg-positive-soft"
      : metric.direction === "down"
        ? "text-down bg-negative-soft"
        : "text-muted bg-surface-2";
  const gradient = ACCENT_GRADIENT[metric.id] ?? "from-sky-500 to-cyan-400";

  // Animate value change
  const [flash, setFlash] = useState(false);
  const prevVal = useRef(metric.value);
  useEffect(() => {
    if (prevVal.current !== metric.value) {
      setFlash(true);
      prevVal.current = metric.value;
      const t = setTimeout(() => setFlash(false), 600);
      return () => clearTimeout(t);
    }
  }, [metric.value]);

  return (
    <div
      className={cn(
        "card-enter glow-border group relative overflow-hidden rounded-[14px] border border-border",
        "bg-surface h-full flex flex-col",
        "min-h-[104px] p-3.5 sm:min-h-[128px] sm:p-4",
        "transition-all duration-300",
        interactive &&
          "cursor-pointer hover:border-accent/35 hover:shadow-card-hover hover:-translate-y-0.5",
      )}
    >
      {/* Top accent line */}
      <div
        className={cn(
          "absolute inset-x-0 top-0 h-[2px] bg-gradient-to-l opacity-70",
          gradient,
        )}
      />

      <div className="flex items-start justify-between gap-2">
        <span className="text-[10px] font-semibold uppercase leading-none tracking-[.12em] text-muted">
          {t(`kpi.${metric.id}`)}
        </span>
        <span
          className="shrink-0 rounded-md border border-border/70 bg-surface-2/70 px-1.5 py-[3px] font-mono text-[9px] font-medium text-muted-light"
          dir="ltr"
        >
          {metric.unit}
        </span>
      </div>

      <div className="mt-3 flex min-w-0 items-baseline gap-1.5">
        <span
          className={cn(
            "font-mono text-[17px] font-black tabular-nums text-ink leading-none transition-all duration-300 sm:text-[26px]",
            "max-w-full overflow-hidden whitespace-nowrap",
            flash && "count-flash",
          )}
          dir="ltr"
        >
          {formatNumber(metric.value)}
        </span>
      </div>

      <div className="mt-2.5 flex items-center justify-between gap-2">
        <span
          className={cn(
            "inline-flex items-center gap-0.5 rounded-md px-1.5 py-1 text-[10px] font-mono font-bold",
            dirColor,
          )}
          dir="ltr"
        >
          <DirIcon className="h-3 w-3" />
          {formatSignedPct(metric.changePct)}
        </span>
      </div>

      {metric.bestBid != null && metric.bestAsk != null && (
        <div className="mt-1 flex items-center gap-2 text-[9px] text-muted/80 font-mono" dir="ltr">
          <span>Bid {formatNumber(metric.bestBid)}</span>
          <span className="text-muted/40">·</span>
          <span>Ask {formatNumber(metric.bestAsk)}</span>
        </div>
      )}

      {metric.sparkline && metric.sparkline.length > 1 && <Sparkline data={metric.sparkline} id={metric.id} />}
    </div>
  );
}
