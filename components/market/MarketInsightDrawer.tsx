"use client";

import { useEffect, useMemo, useState } from "react";
import { ArrowDownRight, ArrowUpRight, Bell, ChartNoAxesCombined, Check, Star, X } from "lucide-react";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { KpiMetric, PricePoint, RiskSnapshot } from "@/lib/types";
import { useLocale } from "@/lib/i18n";
import { cn, formatNumber, formatSignedPct } from "@/lib/utils";

function safeParseString(key: string, fallback: string = ""): string {
  try {
    const stored = localStorage.getItem(key);
    return stored !== null ? JSON.parse(stored) : fallback;
  } catch {
    return fallback;
  }
}

function safeParseArray(key: string, fallback: string[] = []): string[] {
  try {
    const stored = localStorage.getItem(key);
    return stored !== null ? JSON.parse(stored) : fallback;
  } catch {
    return fallback;
  }
}

interface Props { metric: KpiMetric | null; series: PricePoint[]; risk: RiskSnapshot; onClose: () => void; }

export function MarketInsightDrawer({ metric, series, risk, onClose }: Props) {
  if (!metric) return null;
  return <MarketInsightDrawerInner metric={metric} series={series} risk={risk} onClose={onClose} />;
}

function MarketInsightDrawerInner({ metric, series, risk, onClose }: { metric: KpiMetric; series: PricePoint[]; risk: RiskSnapshot; onClose: () => void }) {

  const [range, setRange] = useState<"1H" | "1D" | "1W">("1D");
  const [watching, setWatching] = useState(false);
  const [alertPrice, setAlertPrice] = useState("");
  const [alertSaved, setAlertSaved] = useState(false);
  const [dark, setDark] = useState(false);
  const { t, locale } = useLocale();

  useEffect(() => {
    setDark(document.documentElement.dataset.theme === "dark");
    // Safely parse LocalStorage; never crash on malformed data
    const mid = (metric.id as unknown) as string;
    setWatching(safeParseArray("hormuz-watchlist", []).includes(mid));
    setAlertPrice(safeParseString(`hormuz-alert-${mid}`));
    setAlertSaved(false);
  }, [metric.id]);

  const chart = useMemo(() => {
    // Map metric ID to the matching priceSeries field
    const SERIES_MAP: Record<string, (p: PricePoint) => number> = {
      brent: (p: PricePoint) => p.brent,
      gold: (p: PricePoint) => p.gold,
      gold_18k: (p: PricePoint) => p.gold,
      btc: (p: PricePoint) => p.btc,
      dxy: (p: PricePoint) => p.dxy,
    };
    const mid = metric.id as any;
    const extractor = SERIES_MAP[mid];
    const values = extractor
      ? series.map((p: PricePoint) => extractor(p))
      : metric.sparkline ?? [];
    // Return empty array if no values instead of crashing on Math.min/max later
    if (!values || values.length === 0) return [];
    return values.slice(-(range === "1H" ? 12 : range === "1D" ? 48 : values.length));
  }, [metric.id, range, series]);

  // Compute min/max safely only when chart has points
  const chartValues = chart.length > 0 ? chart : [];
  const numericValues = chartValues.length > 0 ? chartValues.map((c: any) => c.value) : [];
  const min = numericValues.length > 0 ? Math.min(...numericValues) : null;
  const max = numericValues.length > 0 ? Math.max(...numericValues) : null;
  // Build points array; each point may have explicit date/value or fall back to timeline
  const points = chartValues.length > 1
    ? chartValues.map((value: any, i: number) => ({
        date: value.date ?? Date.now() - (chartValues.length - 1 - i) * 300 * 1000,
        value: value.value ?? 0,
      }))
    : [];
  const up = (metric.direction as any) === "up";

  return <div className="fixed inset-0 z-[75] bg-black/40 backdrop-blur-[3px]" onMouseDown={onClose}>
    <aside className="market-drawer" dir={locale === "fa" ? "rtl" : "ltr"} onMouseDown={(e) => e.stopPropagation()}>
      <div className="flex items-start justify-between gap-4 border-b border-border/50 pb-4">
        <div><div className="flex items-center gap-2 text-xs text-muted"><ChartNoAxesCombined className="h-4 w-4 text-accent" /> {t("market.insight")}</div><h2 className="mt-2 text-xl font-bold text-ink">{t(`kpi.${metric.id}`)}</h2><div className="mt-1 flex items-baseline gap-2"><span className="font-mono text-3xl font-bold text-ink" dir="ltr">{formatNumber(metric.value)}</span><span className="text-xs text-muted">{metric.unit}</span></div></div>
        <div className="flex gap-2"><button className={cn("icon-button", watching && "text-oil")} onMouseDown={e => e.stopPropagation()}><Star className="h-4 w-4" fill={watching ? "currentColor" : "none"} /></button><button className="icon-button" onClick={onClose}><X className="h-4 w-4" /></button></div>
      </div>
      <div className="mt-4 grid grid-cols-2 gap-2"><div className="metric-mini"><span>{t("risk.change")}</span><strong className={up ? "text-up" : (metric.direction as any) === "down" ? "text-down" : "text-muted"}>{formatSignedPct(metric.changePct)} {up ? <ArrowUpRight className="inline h-3.5 w-3.5" /> : <ArrowDownRight className="inline h-3.5 w-3.5" />}</strong></div><div className="metric-mini"><span>{t("drawer.riskImpact")}</span><strong className="text-ink">{Math.round(Math.abs((metric.changePct as any) * 3))}%</strong></div></div>
      <div className="mt-4 rounded-xl border border-border/60 bg-bg/40 p-3"><div className="mb-3 flex items-center justify-between"><span className="text-xs font-semibold text-ink">{t("drawer.liveChart")}</span><div className="flex gap-1">{(["1H","1D","1W"] as const).map((x) => <button key={x} onClick={() => setRange(x)} className={cn("range-button", range === x && "active")}>{x}</button>)}</div></div><div className={min !== null && max !== null ? "h-56 w-full" : "h-56 w-full flex items-center justify-center text-muted"}><ResponsiveContainer><AreaChart data={points} margin={{ top: 8, right: 0, left: 0, bottom: 0 }}><defs><linearGradient id="drawer-gradient" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={up ? "#22c55e" : "#06b6d4"} stopOpacity={0.3} /><stop offset="100%" stopColor={up ? "#22c55e" : "#06b6d4"} stopOpacity={0} /></linearGradient></defs><CartesianGrid strokeDasharray="3 3" vertical={false} stroke={dark ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.06)"} /><XAxis dataKey="date" tickLine={false} axisLine={false} tickSize={0} tick={{ fontSize: 9, fill: dark ? "#5a6e88" : "#94a3b8" }} tickFormatter={(t: any) => new Date(t).toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" })} interval="preserveEnd" minTickGap={8} /><YAxis tickLine={false} axisLine={false} tick={{ fontSize: 9, fill: dark ? "#5a6e88" : "#94a3b8" }} tickFormatter={(v: any) => formatNumber(v)} domain={["dataMin - 1", "dataMax + 1"]} /><Tooltip contentStyle={{ backgroundColor: dark ? "#141c2e" : "#ffffff", border: `1px solid ${dark ? "#1e2d44" : "#e2e8f0"}`, borderRadius: "8px", fontSize: "10px", padding: "4px 8px" }} itemStyle={{ color: dark ? "#e8edf5" : "#0f172a", padding: 0 }} labelStyle={{ color: dark ? "#5a6e88" : "#64748b", fontSize: "10px" }} formatter={(v: any) => [formatNumber(v), ""]} labelFormatter={(t: any) => new Date(t).toLocaleString("en-US", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })} /><Area type="monotone" dataKey="value" fill="url(#drawer-gradient)" stroke={up ? "#22c55e" : "#06b6d4"} strokeWidth={2} dot={false} isAnimationActive={false} /></AreaChart></ResponsiveContainer></div></div>
      <div className="mt-4 rounded-xl border border-border/60 bg-surface p-4"><div className="flex items-center justify-between"><div><p className="text-sm font-semibold text-ink">{t("drawer.priceAlert")}</p><p className="mt-1 text-xs text-muted">{t("drawer.alertHint")}</p></div><Bell className="h-4 w-4 text-oil" /></div><div className="mt-3 flex gap-2"><input value={alertPrice} onChange={(e: any) => setAlertPrice(e.target.value)} inputMode="decimal" placeholder={t("drawer.placeholder")} className="field flex-1" dir="ltr" /><button onClick={() => { const mid = metric.id as any; if (!alertPrice || !Number.isFinite(Number(alertPrice))) return; localStorage.setItem(`hormuz-alert-${mid}`, alertPrice); setAlertSaved(true); }} className="button-primary">{alertSaved ? <Check className="h-4 w-4" /> : t("drawer.save")}</button></div></div>
      <div className="mt-4 rounded-xl border border-border/60 bg-surface p-4"><p className="text-sm font-semibold text-ink">{t("drawer.riskAssess")}</p><p className="mt-2 text-xs leading-6 text-muted">{t("drawer.riskDetail", { score: risk.score, level: risk.level })}</p></div>
    </aside>
  </div>;
}