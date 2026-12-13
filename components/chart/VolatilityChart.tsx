"use client";

import { useEffect, useMemo, useState } from "react";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { usePrices } from "@/hooks/usePrices";
import { useLocale } from "@/lib/i18n";
import { cn, formatNumber } from "@/lib/utils";

type MarketKey = "brent" | "gold" | "btc" | "dxy";

const SERIES: Array<{ key: MarketKey; label: string; color: string; unit: string }> = [
  { key: "brent", label: "Brent", color: "var(--warning)", unit: "$/bbl" },
  { key: "gold", label: "Gold", color: "#c8b07a", unit: "$/oz" },
  { key: "btc", label: "BTC", color: "var(--accent)", unit: "$" },
  { key: "dxy", label: "DXY", color: "var(--ink-secondary)", unit: "index" },
];

interface ChartPoint { date: string; value: number; ts: number; }

export function VolatilityChart() {
  const { data, isLoading, isError } = usePrices();
  const { t } = useLocale();
  const [selected, setSelected] = useState<MarketKey>("brent");
  const [dark, setDark] = useState(false);
  const [windowSecs, setWindowSecs] = useState(86400);

  useEffect(() => {
    const sync = () => setDark(document.documentElement.dataset.theme === "dark");
    sync();
    const observer = new MutationObserver(sync);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    return () => observer.disconnect();
  }, []);

  const active = SERIES.find((item) => item.key === selected) ?? SERIES[0]!;

  const allPoints = useMemo<ChartPoint[]>(() => {
    return (data?.series.data ?? [])
      .map((point) => {
        const value = Number(point[selected]);
        const ts = Date.parse(point.t);
        if (!Number.isFinite(value) || !Number.isFinite(ts)) return null;
        return { date: point.t, value, ts };
      })
      .filter((point): point is ChartPoint => point !== null);
  }, [data, selected]);

  const points = useMemo<ChartPoint[]>(() => {
    if (!allPoints.length) return [];
    const latest = allPoints[allPoints.length - 1]!.ts;
    const cutoff = latest - windowSecs * 1000;
    return allPoints.filter((p) => p.ts >= cutoff);
  }, [allPoints, windowSecs]);

  const value = points.at(-1)?.value ?? 0;
  const previous = points.at(-2)?.value ?? value;
  const momentum = value > previous ? "up" : value < previous ? "down" : "flat";
  const momentumColor = momentum === "up" ? "var(--positive)" : momentum === "down" ? "var(--negative)" : "var(--muted)";

  if (isLoading) {
    return (
      <div className="panel h-full p-4 sm:p-5">
        <div className="mb-3 text-[11px] text-muted">{t("chart.loading")}</div>
        <div className="h-[200px] animate-pulse rounded-[8px] border border-border-subtle bg-surface-2 sm:h-[280px]" />
      </div>
    );
  }

  if (isError) {
    return (
      <div className="panel h-full p-4 sm:p-5" dir="ltr">
        <div className="flex h-[200px] items-center justify-center rounded-[8px] border border-negative/30 bg-negative-soft text-sm text-negative sm:h-[280px]">
          {t("chart.error")}
        </div>
      </div>
    );
  }

  if (!data || !points.length) {
    return (
      <div className="panel h-full p-4 sm:p-5" dir="ltr">
        <div className="flex h-[200px] items-center justify-center rounded-[8px] border border-border-subtle bg-surface-2 text-sm text-muted sm:h-[280px]">
          {t("chart.noData")}
        </div>
      </div>
    );
  }

  const WINDOWS = [
    { label: "1h", secs: 3600 },
    { label: "6h", secs: 21600 },
    { label: "12h", secs: 43200 },
    { label: "1d", secs: 86400 },
    { label: "5d", secs: 432000 },
  ] as const;

  const formatTooltipDate = (iso: string) => {
    const d = new Date(iso);
    return d.toLocaleString("en-US", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });
  };

  return (
    <div className="panel h-full p-4 sm:p-5" dir="ltr">
      <div className="panel-head-row">
        <div className="min-w-0">
          <span className="eyebrow">{t("chart.title")}</span>
          <div className="mt-3 flex flex-wrap items-baseline gap-2">
            <span className="font-mono text-[28px] font-medium leading-none tabular-nums text-ink" dir="ltr">{formatNumber(value, 4)}</span>
            <span className="text-xs text-muted">{active.unit}</span>
            <span className="font-mono text-[11px] font-medium" style={{ color: momentumColor }}>
              {momentum === "up" ? "+" : momentum === "down" ? "-" : "·"}
            </span>
            <span className="ms-2 inline-flex items-center gap-2 rounded-[4px] border border-border bg-surface-2 px-2 py-1 font-mono text-[10px] text-muted">
              <span className="h-1.5 w-1.5 rounded-full bg-positive" /> {t("chart.live")}
            </span>
          </div>
          <p className="panel-sub">{t("chart.hint")}</p>
        </div>

        <div className="flex flex-col items-end gap-2">
          <div className="segmented">
            {SERIES.map((item) => (
              <button key={item.key} onClick={() => setSelected(item.key)} className={cn("range-button", selected === item.key && "active")}>{item.label}</button>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-1">
            {WINDOWS.map((w) => (
              <button key={w.secs} onClick={() => setWindowSecs(w.secs)} className={cn("range-button", windowSecs === w.secs && "active")}>{w.label}</button>
            ))}
          </div>
        </div>
      </div>

      <div className="h-[220px] w-full sm:h-[280px]">
        <ResponsiveContainer>
          <AreaChart data={points} margin={{ top: 8, right: 0, left: 0, bottom: 0 }}>
            <defs>
              <linearGradient id="volatility-gradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={active.color} stopOpacity={0.18} />
                <stop offset="100%" stopColor={active.color} stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={dark ? "rgba(176,196,188,0.08)" : "rgba(22,26,25,0.08)"} />
            <XAxis dataKey="date" tickLine={false} axisLine={false} tick={{ fontSize: 10, fill: dark ? "#6f7a76" : "#7c8784" }} tickFormatter={(is) => formatTooltipDate(is as string)} interval="preserveEnd" minTickGap={24} />
            <YAxis tickLine={false} axisLine={false} tick={{ fontSize: 10, fill: dark ? "#6f7a76" : "#7c8784" }} width={56} tickFormatter={(v) => formatNumber(v as number, 2)} domain={["dataMin - (dataMax-dataMin)*0.1", "dataMax + (dataMax-dataMin)*0.1"]} />
            <Tooltip contentStyle={{ backgroundColor: dark ? "#12161a" : "#f8faf9", border: `1px solid ${dark ? "rgba(176,196,188,0.14)" : "#d7ddda"}`, borderRadius: "6px", fontSize: "11px", padding: "6px 8px" }} itemStyle={{ color: dark ? "#e6ebe8" : "#161a19", padding: 0 }} labelStyle={{ color: dark ? "#87938f" : "#626d6a", fontSize: "10px" }} formatter={(v) => [formatNumber(v as number, 4), active.label]} labelFormatter={(iso) => formatTooltipDate(iso as string)} />
            <Area dataKey="value" fill="url(#volatility-gradient)" stroke={active.color} strokeWidth={1.5} dot={false} isAnimationActive={false} />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
