"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ShieldAlert } from "lucide-react";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { useDashboardRisk } from "@/components/providers/DashboardLiveProvider";
import { useLocale } from "@/lib/i18n";
import { cn } from "@/lib/utils";

function riskTone(score: number): "low" | "moderate" | "high" {
  if (score <= 40) return "low";
  if (score <= 70) return "moderate";
  return "high";
}

const toneVar = {
  low: "var(--positive)",
  moderate: "var(--warning)",
  high: "var(--negative)",
} as const;

interface RiskPoint { date: string; score: number; }

function AnimatedNumber({ value }: { value: number }) {
  const [display, setDisplay] = useState(value);
  const animRef = useRef<number | null>(null);
  const prevRef = useRef(value);
  useEffect(() => () => { if (animRef.current) cancelAnimationFrame(animRef.current); }, []);
  useEffect(() => {
    const prev = prevRef.current;
    if (prev === value) return;
    prevRef.current = value;
    if (animRef.current) cancelAnimationFrame(animRef.current);
    const start = performance.now();
    const duration = 400;
    const animate = (now: number) => {
      const progress = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(Math.round(prev + (value - prev) * eased));
      if (progress < 1) animRef.current = requestAnimationFrame(animate);
    };
    animRef.current = requestAnimationFrame(animate);
  }, [value]);
  return <>{display}</>;
}

export function RiskCard() {
  const { risk, riskHistory, riskStatus, hasSnapshot } = useDashboardRisk();
  const { t } = useLocale();
  const hasRiskData = risk.updatedAt !== new Date(0).toISOString();
  const isLoading = !hasRiskData && (!hasSnapshot || riskStatus !== "DEGRADED");
  const tone = riskTone(risk.score);
  const color = toneVar[tone];
  const [dark, setDark] = useState(false);

  useEffect(() => {
    const sync = () => setDark(document.documentElement.dataset.theme === "dark");
    sync();
    const observer = new MutationObserver(sync);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    return () => observer.disconnect();
  }, []);

  const points = useMemo<RiskPoint[]>(() => riskHistory.map((p) => ({ date: p.t, score: p.score })), [riskHistory]);
  const contributors = risk.contributors.filter((x) => x.score > 0).slice().sort((a, b) => b.score - a.score).slice(0, 5);
  const maxContributor = Math.max(1, ...contributors.map((c) => c.score));

  return (
    <div className="panel h-full p-4 sm:p-5">
      <div className="panel-head-row">
        <div className="min-w-0">
          <span className="eyebrow">{t("risk.subtitle")}</span>
          <p className="panel-title mt-2">{t("risk.title")}</p>
        </div>
        <div className="grid h-9 w-9 shrink-0 place-items-center rounded-[6px] border border-border bg-surface-2 text-muted">
          <ShieldAlert className="h-4 w-4" />
        </div>
      </div>

      <div className="relative flex items-center gap-4 overflow-hidden rounded-[8px] border border-border-subtle bg-surface-2 p-4">
        <div className="pointer-events-none absolute -right-6 -top-6 h-28 w-28 opacity-60" aria-hidden>
          <div className="radar-sweep" />
        </div>
        <div className="relative flex flex-col items-start">
          <span className={cn("font-mono text-[44px] font-medium leading-none tabular-nums", isLoading ? "text-muted" : "text-ink")} style={!isLoading ? { color } : undefined} dir="ltr">
            {isLoading ? "—" : <AnimatedNumber value={risk.score} />}
          </span>
          <span className="mt-2 text-[10px] font-mono text-muted-light">/ 100</span>
        </div>
        <div className="min-w-0 flex-1">
          <span className={cn("inline-flex rounded-[4px] border px-2 py-1 text-[11px] font-medium", isLoading ? "border-border text-muted" : "")}
            style={!isLoading ? { color, borderColor: `color-mix(in srgb, ${color} 30%, transparent)`, background: `color-mix(in srgb, ${color} 10%, transparent)` } : undefined}>
            {isLoading ? t("risk.waitingData") : t(`risk.level.${risk.level}`)}
          </span>
          <p className="mt-2 text-[12px] leading-5 text-muted">
            {isLoading ? t("risk.waitingData") : t(`risk.desc.${tone.toUpperCase()}`)}
          </p>
        </div>
      </div>

      <div className="mt-4 h-[120px] w-full sm:h-[140px]">
        {isLoading ? (
          <div className="flex h-full items-center justify-center rounded-[8px] border border-border-subtle bg-surface-2 text-xs text-muted">{t("risk.waitingData")}</div>
        ) : points.length >= 2 ? (
          <ResponsiveContainer>
            <AreaChart data={points} margin={{ top: 8, right: 0, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="risk-gradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={color} stopOpacity={0.18} />
                  <stop offset="100%" stopColor={color} stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={dark ? "rgba(176,196,188,0.08)" : "rgba(22,26,25,0.08)"} />
              <XAxis dataKey="date" tickLine={false} axisLine={false} tick={{ fontSize: 10, fill: dark ? "#6f7a76" : "#7c8784" }} tickFormatter={(v) => new Date(v as string).toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" })} interval="preserveEnd" minTickGap={24} />
              <YAxis tickLine={false} axisLine={false} tick={{ fontSize: 10, fill: dark ? "#6f7a76" : "#7c8784" }} width={28} domain={["dataMin - 1", "dataMax + 1"]} />
              <Tooltip contentStyle={{ backgroundColor: dark ? "#12161a" : "#f8faf9", border: `1px solid ${dark ? "rgba(176,196,188,0.14)" : "#d7ddda"}`, borderRadius: "6px", fontSize: "11px", padding: "6px 8px" }} itemStyle={{ color: dark ? "#e6ebe8" : "#161a19", padding: 0 }} labelStyle={{ color: dark ? "#87938f" : "#626d6a", fontSize: "10px" }} formatter={(v) => [Math.round(v as number), t("status.risk")]} />
              <Area type="monotone" dataKey="score" fill="url(#risk-gradient)" stroke={color} strokeWidth={1.5} dot={false} isAnimationActive={false} />
            </AreaChart>
          </ResponsiveContainer>
        ) : (
          <div className="flex h-full items-center justify-center text-xs text-muted">{t("risk.waitingData")}</div>
        )}
      </div>

      <div className="mt-5 space-y-3">
        <p className="eyebrow">{t("risk.factors")}</p>
        {contributors.map((item) => (
          <div key={item.label}>
            <div className="mb-1.5 flex items-center justify-between gap-4 text-[11px]">
              <span className="text-muted">{item.label}</span>
              <span className="font-mono font-medium tabular-nums" style={{ color }} dir="ltr">+{item.score}</span>
            </div>
            <div className="h-1 overflow-hidden rounded-[2px] bg-surface-3" dir="ltr">
              <div className="h-full rounded-[2px]" style={{ width: `${(item.score / maxContributor) * 100}%`, backgroundColor: color, opacity: 0.85 }} />
            </div>
          </div>
        ))}
        {!contributors.length && <p className="text-[11px] text-muted">{isLoading ? t("risk.waitingData") : t("risk.noFactors")}</p>}
      </div>
    </div>
  );
}
