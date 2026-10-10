"use client";

import { useEffect, useMemo, useState } from "react";
import { ArrowDownRight, ArrowUpRight, Bell, ChartNoAxesCombined, Check, Star, X } from "lucide-react";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { KpiMetric, PricePoint, RiskSnapshot } from "@/lib/types";
import { useLocale } from "@/lib/i18n";
import { cn, formatNumber, formatSignedPct } from "@/lib/utils";

interface Props { metric: KpiMetric | null; series: PricePoint[]; risk: RiskSnapshot; onClose: () => void; }

export function MarketInsightDrawer({ metric, series, risk, onClose }: Props) {
  const [range, setRange] = useState<"1H" | "1D" | "1W">("1D");
  const [watching, setWatching] = useState(false);
  const [alertPrice, setAlertPrice] = useState("");
  const [alertSaved, setAlertSaved] = useState(false);
  const [dark, setDark] = useState(false);
  const { t, locale } = useLocale();

  useEffect(() => {
    setDark(document.documentElement.dataset.theme === "dark");
    if (!metric) return;
    const saved = JSON.parse(localStorage.getItem("hormuz-watchlist") ?? "[]") as string[];
    setWatching(saved.includes(metric.id));
    setAlertPrice(localStorage.getItem(`hormuz-alert-${metric.id}`) ?? "");
    setAlertSaved(false);
  }, [metric]);

  const chart = useMemo(() => {
    if (!metric) return [];
    // Map metric ID to the matching priceSeries field
    const SERIES_MAP: Record<string, (p: PricePoint) => number> = {
      brent: (p) => p.brent,
      gold: (p) => p.gold,
      gold_18k: (p) => p.gold,
      btc: (p) => p.btc,
      dxy: (p) => p.dxy,
    };
    const extractor = SERIES_MAP[metric.id];
    const values = extractor
      ? series.map(extractor)
      : metric.sparkline ?? [];
    return values.slice(-(range === "1H" ? 12 : range === "1D" ? 48 : values.length));
  }, [metric, range, series]);

  if (!metric) return null;
  const toggleWatch = () => {
    const saved = JSON.parse(localStorage.getItem("hormuz-watchlist") ?? "[]") as string[];
    const next = saved.includes(metric.id) ? saved.filter((x) => x !== metric.id) : [...saved, metric.id];
    localStorage.setItem("hormuz-watchlist", JSON.stringify(next)); setWatching(next.includes(metric.id));
  };
  const saveAlert = () => { if (!alertPrice || !Number.isFinite(Number(alertPrice))) return; localStorage.setItem(`hormuz-alert-${metric.id}`, alertPrice); setAlertSaved(true); };
  const min = Math.min(...chart), max = Math.max(...chart);
  const points = chart.length > 1 ? chart.map((value, i) => ({
    date: Date.now() - (chart.length - 1 - i) * 300 * 1000,
    value,
  })) : [];
  const up = metric.direction === "up";

  return <div className="fixed inset-0 z-[75] bg-black/40 backdrop-blur-[3px]" onMouseDown={onClose}>
    <aside className="market-drawer" dir={locale === "fa" ? "rtl" : "ltr"} onMouseDown={(e) => e.stopPropagation()}>
      <div className="flex items-start justify-between gap-4 border-b border-border/50 pb-4">
        <div><div className="flex items-center gap-2 text-xs text-muted"><ChartNoAxesCombined className="h-4 w-4 text-accent" /> {t("market.insight")}</div><h2 className="mt-2 text-xl font-bold text-ink">{t(`kpi.${metric.id}`)}</h2><div className="mt-1 flex items-baseline gap-2"><span className="font-mono text-3xl font-bold text-ink" dir="ltr">{formatNumber(metric.value)}</span><span className="text-xs text-muted">{metric.unit}</span></div></div>
        <div className="flex gap-2"><button className={cn("icon-button", watching && "text-oil")} onClick={toggleWatch}><Star className="h-4 w-4" fill={watching ? "currentColor" : "none"} /></button><button className="icon-button" onClick={onClose}><X className="h-4 w-4" /></button></div>
      </div>
      <div className="mt-4 grid grid-cols-2 gap-2"><div className="metric-mini"><span>{t("risk.change")}</span><strong className={up ? "text-up" : metric.direction === "down" ? "text-down" : "text-muted"}>{formatSignedPct(metric.changePct)} {up ? <ArrowUpRight className="inline h-3.5 w-3.5" /> : <ArrowDownRight className="inline h-3.5 w-3.5" />}</strong></div><div className="metric-mini"><span>{t("drawer.riskImpact")}</span><strong className="text-ink">{Math.round(Math.abs(metric.changePct) * 3)}%</strong></div></div>
      <div className="mt-4 rounded-xl border border-border/60 bg-bg/40 p-3"><div className="mb-3 flex items-center justify-between"><span className="text-xs font-semibold text-ink">{t("drawer.liveChart")}</span><div className="flex gap-1">{(["1H","1D","1W"] as const).map((x) => <button key={x} onClick={() => setRange(x)} className={cn("range-button", range === x && "active")}>{x}</button>)}</div></div><div className="h-56 w-full"><ResponsiveContainer><AreaChart data={points} margin={{ top: 8, right: 0, left: 0, bottom: 0 }}><defs><linearGradient id="drawer-gradient" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={up ? "#22c55e" : "#06b6d4"} stopOpacity={0.3} /><stop offset="100%" stopColor={up ? "#22c55e" : "#06b6d4"} stopOpacity={0} /></linearGradient></defs><CartesianGrid strokeDasharray="3 3" vertical={false} stroke={dark ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.06)"} /><XAxis dataKey="date" tickLine={false} axisLine={false} tickSize={0} tick={{ fontSize: 9, fill: dark ? "#5a6e88" : "#94a3b8" }} tickFormatter={(t) => new Date(t as number).toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" })} interval="preserveEnd" minTickGap={8} /><YAxis tickLine={false} axisLine={false} tick={{ fontSize: 9, fill: dark ? "#5a6e88" : "#94a3b8" }} tickFormatter={(v) => formatNumber(v as number)} domain={["dataMin - 1", "dataMax + 1"]} /><Tooltip contentStyle={{ backgroundColor: dark ? "#141c2e" : "#ffffff", border: `1px solid ${dark ? "#1e2d44" : "#e2e8f0"}`, borderRadius: "8px", fontSize: "10px", padding: "4px 8px" }} itemStyle={{ color: dark ? "#e8edf5" : "#0f172a", padding: 0 }} labelStyle={{ color: dark ? "#5a6e88" : "#64748b", fontSize: "10px" }} formatter={(v) => [formatNumber(v as number), ""]} labelFormatter={(t) => new Date(t as unknown as string | number).toLocaleString("en-US", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })} /><Area type="monotone" dataKey="value" fill="url(#drawer-gradient)" stroke={up ? "#22c55e" : "#06b6d4"} strokeWidth={2} dot={false} isAnimationActive={false} /></AreaChart></ResponsiveContainer></div></div>
      <div className="mt-4 rounded-xl border border-border/60 bg-surface p-4"><div className="flex items-center justify-between"><div><p className="text-sm font-semibold text-ink">{t("drawer.priceAlert")}</p><p className="mt-1 text-xs text-muted">{t("drawer.alertHint")}</p></div><Bell className="h-4 w-4 text-oil" /></div><div className="mt-3 flex gap-2"><input value={alertPrice} onChange={(e) => setAlertPrice(e.target.value)} inputMode="decimal" placeholder={t("drawer.placeholder")} className="field flex-1" dir="ltr" /><button onClick={saveAlert} className="button-primary">{alertSaved ? <Check className="h-4 w-4" /> : t("drawer.save")}</button></div></div>
      <div className="mt-4 rounded-xl border border-border/60 bg-surface p-4"><p className="text-sm font-semibold text-ink">{t("drawer.riskAssess")}</p><p className="mt-2 text-xs leading-6 text-muted">{t("drawer.riskDetail", { score: risk.score, level: risk.level })}</p></div>
    </aside>
  </div>;
}
