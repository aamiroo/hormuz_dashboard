"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ShieldAlert } from "lucide-react";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { useDashboardRisk } from "@/components/providers/DashboardLiveProvider";
import { useLocale } from "@/lib/i18n";
import { cn } from "@/lib/utils";

function riskTone(score: number): "green" | "yellow" | "red" {
  if (score <= 40) return "green";
  if (score <= 70) return "yellow";
  return "red";
}

const toneColor = { green: "#10b981", yellow: "#f59e0b", red: "#f43f5e" } as const;

const toneClass = {
  green: {
    text: "text-emerald-500",
    soft: "bg-emerald-500/10",
    border: "border-emerald-500/30",
    gradient: "from-emerald-500 to-green-400",
  },
  yellow: {
    text: "text-amber-500",
    soft: "bg-amber-500/10",
    border: "border-amber-500/30",
    gradient: "from-amber-500 to-yellow-400",
  },
  red: {
    text: "text-rose-500",
    soft: "bg-rose-500/10",
    border: "border-rose-500/30",
    gradient: "from-rose-500 to-pink-400",
  },
} as const;

interface RiskPoint {
  date: string;
  score: number;
}

/** Animates number from previous value to new value using requestAnimationFrame */
function AnimatedNumber({ value }: { value: number }) {
  const [display, setDisplay] = useState(value);
  const animRef = useRef<number | null>(null);
  const prevRef = useRef(value);
  // Cancel any pending animation frame before starting a new one
  useEffect(() => {
    return () => { if (animRef.current) cancelAnimationFrame(animRef.current); };
  }, []);
  useEffect(() => {
    const prev = prevRef.current;
    if (prev === value) return;
    prevRef.current = value;
    animRef.current && cancelAnimationFrame(animRef.current);
    const start = performance.now();
    const duration = 500;
    const animate = (now: number) => {
      const elapsed = now - start;
      const progress = Math.min(elapsed / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3); // ease-out cubic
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
  const classes = toneClass[tone];
  const [dark, setDark] = useState(false);

  useEffect(() => {
    const sync = () => setDark(document.documentElement.dataset.theme === "dark");
    sync();
    const observer = new MutationObserver(sync);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    return () => observer.disconnect();
  }, []);

  const points = useMemo<RiskPoint[]>(() => {
    return riskHistory.map((p) => ({
      date: p.t,
      score: p.score,
    }));
  }, [riskHistory]);

  const contributors = risk.contributors
    .filter((x) => x.score > 0)
    .slice()
    .sort((a, b) => b.score - a.score)
    .slice(0, 5);
  const maxContributor = Math.max(1, ...contributors.map((c) => c.score));

  return (
    <div className={cn("panel p-4 sm:p-5 h-full", classes.border)}>
      <div className="panel-head-row">
        <div className="min-w-0">
          <span className="eyebrow">{t("risk.subtitle")}</span>
          <p className="panel-title mt-1.5">{t("risk.title")}</p>
        </div>
        <div className={cn("grid h-10 w-10 shrink-0 place-items-center rounded-xl ring-1 ring-inset", classes.soft, classes.border)}>
          <ShieldAlert className={cn("h-5 w-5", classes.text)} />
        </div>
      </div>

      <div className="flex items-center gap-4 rounded-xl border border-border/60 bg-surface-2/60 p-3.5">
        <div className="flex flex-col items-center">
          <span className={cn("font-mono text-[46px] font-black tabular-nums leading-none", isLoading ? "text-muted" : classes.text)} dir="ltr">
            {isLoading ? "—" : <AnimatedNumber value={risk.score} />}
          </span>
          <span className="mt-1.5 text-[10px] text-muted">{t("risk.outOf100")}</span>
        </div>
        <div className="min-w-0 flex-1">
          <span className={cn("inline-flex rounded-full px-2.5 py-1 text-[11px] font-bold ring-1 ring-inset", isLoading ? "bg-surface text-muted border-border" : cn(classes.soft, classes.border, classes.text))}>
            {isLoading ? t("risk.waitingData") : t(`risk.level.${risk.level}`)}
          </span>
          <p className="mt-2 text-[11.5px] leading-6 text-muted">
            {isLoading ? t("risk.waitingData") : t(`risk.desc.${tone.toUpperCase()}`)}
          </p>
        </div>
      </div>

      {/* Live Risk Line Chart */}
      <div className="mt-4 h-[110px] sm:h-[140px] w-full">
        {isLoading ? (
          <div className="flex h-full items-center justify-center rounded-xl border border-border/30 bg-surface/50 text-xs text-muted">
            {t("risk.waitingData")}
          </div>
        ) : points.length >= 2 ? (
          <ResponsiveContainer>
            <AreaChart data={points} margin={{ top: 4, right: 0, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="risk-gradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={toneColor[tone]} stopOpacity={0.25} />
                  <stop offset="100%" stopColor={toneColor[tone]} stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={dark ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.06)"} />
              <XAxis
                dataKey="date"
                tickLine={false}
                axisLine={false}
                tickSize={0}
                tick={{ fontSize: 8, fill: dark ? "#5a6e88" : "#94a3b8" }}
                tickFormatter={(is) => new Date(is as string).toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" })}
                interval="preserveEnd"
                minTickGap={6}
              />
              <YAxis
                tickLine={false}
                axisLine={false}
                tick={{ fontSize: 8, fill: dark ? "#5a6e88" : "#94a3b8" }}
                tickFormatter={(v) => Math.round(v).toString()}
                domain={["dataMin - 1", "dataMax + 1"]}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: dark ? "#141c2e" : "#ffffff",
                  border: `1px solid ${dark ? "#1e2d44" : "#e2e8f0"}`,
                  borderRadius: "8px",
                  fontSize: "10px",
                  padding: "4px 8px",
                }}
                itemStyle={{ color: dark ? "#e8edf5" : "#0f172a", padding: 0 }}
                labelStyle={{ color: dark ? "#5a6e88" : "#64748b", fontSize: "10px" }}
                formatter={(v) => [Math.round(v as number), "Score"]}
              />
              <Area
                type="monotone"
                dataKey="score"
                fill="url(#risk-gradient)"
                stroke={toneColor[tone]}
                strokeWidth={2}
                dot={false}
                isAnimationActive={false}
              />
            </AreaChart>
          </ResponsiveContainer>
        ) : (
          <div className="flex h-full items-center justify-center text-xs text-muted">
            {t("risk.waitingData")}
          </div>
        )}
      </div>

      <div className="mt-5 space-y-2.5">
        <p className="eyebrow">{t("risk.factors")}</p>
        {contributors.map((item) => (
          <div key={item.label}>
            <div className="mb-1 flex items-center justify-between text-[11px]">
              <span className="text-muted">{item.label}</span>
              <span className={cn("font-mono font-semibold", classes.text)} dir="ltr">
                +{item.score}
              </span>
            </div>
            <div className="h-1.5 overflow-hidden rounded-full bg-bg/80" dir="ltr">
              <div
                className="h-full rounded-full transition-all duration-700 ease-out"
                style={{ width: `${(item.score / maxContributor) * 100}%`, backgroundColor: toneColor[tone] }}
              />
            </div>
          </div>
        ))}
        {!contributors.length && (
          <p className="text-[11px] text-muted">{isLoading ? t("risk.waitingData") : t("risk.noFactors")}</p>
        )}
      </div>
    </div>
  );
}
