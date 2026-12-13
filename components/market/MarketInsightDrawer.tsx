"use client";

import { useEffect, useMemo, useState } from "react";
import { ArrowDownRight, ArrowUpRight, Bell, ChartNoAxesCombined, Check, Star, X } from "lucide-react";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { KpiMetric, PricePoint, RiskSnapshot } from "@/lib/types";
import { buildDrawerChartPoints } from "@/lib/market-chart";
import { useLocale } from "@/lib/i18n";
import { cn, formatNumber, formatSignedPct } from "@/lib/utils";

function safeParseString(key: string, fallback: string = ""): string {
  try { const stored = localStorage.getItem(key); return stored !== null ? JSON.parse(stored) : fallback; } catch { return fallback; }
}
function safeParseArray(key: string, fallback: string[] = []): string[] {
  try { const stored = localStorage.getItem(key); return stored !== null ? JSON.parse(stored) : fallback; } catch { return fallback; }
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
    const mid = (metric.id as unknown) as string;
    setWatching(safeParseArray("hormuz-watchlist", []).includes(mid));
    setAlertPrice(safeParseString(`hormuz-alert-${mid}`));
    setAlertSaved(false);
  }, [metric.id]);

  const points = useMemo(() => buildDrawerChartPoints({ metricId: String(metric.id), series, sparkline: metric.sparkline, updatedAt: metric.updatedAt, range }), [metric.id, metric.sparkline, metric.updatedAt, range, series]);
  const up = metric.direction === "up";
  const down = metric.direction === "down";
  const tone = up ? "var(--positive)" : down ? "var(--negative)" : "var(--muted)";

  return (
    <div className="fixed inset-0 z-[75] bg-black/40" onMouseDown={onClose}>
      <aside className="market-drawer" dir={locale === "fa" ? "rtl" : "ltr"} onMouseDown={(e) => e.stopPropagation()}>
        <div className="flex items-start justify-between gap-4 border-b border-border pb-4">
          <div>
            <div className="flex items-center gap-2 text-[11px] text-muted"><ChartNoAxesCombined className="h-4 w-4 text-muted-light" /> {t("market.insight")}</div>
            <h2 className="mt-2 text-[20px] font-medium text-ink">{t(`kpi.${metric.id}`)}</h2>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="font-mono text-[32px] font-medium tabular-nums text-ink" dir="ltr">{formatNumber(metric.value)}</span>
              <span className="text-xs text-muted">{metric.unit}</span>
            </div>
          </div>
          <div className="flex gap-2">
            <button className={cn("icon-button", watching && "text-warning")} onMouseDown={e => e.stopPropagation()} aria-label="watch"><Star className="h-4 w-4" fill={watching ? "currentColor" : "none"} /></button>
            <button className="icon-button" onClick={onClose} aria-label={t("modal.close")}><X className="h-4 w-4" /></button>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-3">
          <div className="metric-mini"><span>{t("risk.change")}</span><strong style={{ color: tone }} dir="ltr">{formatSignedPct(metric.changePct)} {up ? <ArrowUpRight className="inline h-3.5 w-3.5" /> : down ? <ArrowDownRight className="inline h-3.5 w-3.5" /> : null}</strong></div>
          <div className="metric-mini"><span>{t("drawer.riskImpact")}</span><strong dir="ltr">{Math.round(Math.abs((metric.changePct as number) * 3))}%</strong></div>
        </div>

        <div className="mt-4 rounded-[8px] border border-border-subtle bg-surface-2 p-4">
          <div className="mb-3 flex items-center justify-between gap-4">
            <span className="text-[12px] font-medium text-ink">{t("drawer.liveChart")}</span>
            <div className="segmented">{(["1H","1D","1W"] as const).map((x) => <button key={x} onClick={() => setRange(x)} className={cn("range-button", range === x && "active")}>{x}</button>)}</div>
          </div>
          <div className="h-56 w-full">
            {points.length > 1 ? (
              <ResponsiveContainer>
                <AreaChart data={points} margin={{ top: 8, right: 0, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="drawer-gradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="var(--accent)" stopOpacity={0.18} />
                      <stop offset="100%" stopColor="var(--accent)" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={dark ? "rgba(176,196,188,0.08)" : "rgba(22,26,25,0.08)"} />
                  <XAxis dataKey="date" tickLine={false} axisLine={false} tick={{ fontSize: 10, fill: dark ? "#6f7a76" : "#7c8784" }} tickFormatter={(v: any) => new Date(v).toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" })} interval="preserveEnd" minTickGap={24} />
                  <YAxis tickLine={false} axisLine={false} tick={{ fontSize: 10, fill: dark ? "#6f7a76" : "#7c8784" }} width={48} tickFormatter={(v: any) => formatNumber(v)} domain={["dataMin - 1", "dataMax + 1"]} />
                  <Tooltip contentStyle={{ backgroundColor: dark ? "#12161a" : "#f8faf9", border: `1px solid ${dark ? "rgba(176,196,188,0.14)" : "#d7ddda"}`, borderRadius: "6px", fontSize: "11px" }} formatter={(v: any) => [formatNumber(v), ""]} labelFormatter={(v: any) => new Date(v).toLocaleString("en-US", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })} />
                  <Area type="monotone" dataKey="value" fill="url(#drawer-gradient)" stroke="var(--accent)" strokeWidth={1.5} dot={false} isAnimationActive={false} />
                </AreaChart>
              </ResponsiveContainer>
            ) : <div className="flex h-full items-center justify-center text-sm text-muted">{t("chart.noData")}</div>}
          </div>
        </div>

        <div className="mt-4 rounded-[8px] border border-border-subtle bg-surface-2 p-4">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-[13px] font-medium text-ink">{t("drawer.priceAlert")}</p>
              <p className="mt-1 text-[11px] leading-5 text-muted">{t("drawer.alertHint")}</p>
            </div>
            <Bell className="h-4 w-4 text-muted-light" />
          </div>
          <div className="mt-3 flex gap-2">
            <input value={alertPrice} onChange={(e: any) => setAlertPrice(e.target.value)} inputMode="decimal" placeholder={t("drawer.placeholder")} className="field flex-1" dir="ltr" />
            <button onClick={() => { const mid = metric.id as any; if (!alertPrice || !Number.isFinite(Number(alertPrice))) return; localStorage.setItem(`hormuz-alert-${mid}`, alertPrice); setAlertSaved(true); }} className="button-primary">{alertSaved ? <Check className="h-4 w-4" /> : t("drawer.save")}</button>
          </div>
        </div>

        <div className="mt-4 rounded-[8px] border border-border-subtle bg-surface-2 p-4">
          <p className="text-[13px] font-medium text-ink">{t("drawer.riskAssess")}</p>
          <p className="mt-2 text-[12px] leading-5 text-muted">{t("drawer.riskDetail", { score: risk.score, level: risk.level })}</p>
        </div>
      </aside>
    </div>
  );
}
