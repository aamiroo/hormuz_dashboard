"use client";

import { useDashboardLive } from "@/components/providers/DashboardLiveProvider";

function signalColor(score: number): string {
  if (score <= 30) return "var(--positive, #10b981)";
  if (score <= 60) return "var(--accent-warm, #f59e0b)";
  return "var(--negative, #ef4444)";
}

function RiskSignalItem({ item, rank }: { item: { label: string; score: number }; rank: number }) {
  return (
    <div className="flex items-center gap-3 rounded-xl border border-border/50 bg-surface-2/50 px-3 py-2.5 transition-all duration-200 hover:border-accent/30 hover:bg-surface-2">
      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-accent/20 bg-accent-soft font-mono text-[10px] font-bold text-accent tabular-nums">
        {rank}
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-2">
          <span className="truncate text-[11.5px] font-medium text-ink">{item.label}</span>
          <span
            className="shrink-0 font-mono text-xs font-bold tabular-nums"
            dir="ltr"
            style={{ color: signalColor(item.score) }}
          >
            {item.score}
          </span>
        </div>
        <div className="mt-2 h-[4px] overflow-hidden rounded-full bg-border/50" dir="ltr">
          <div
            className="h-full rounded-full transition-all duration-700 ease-out"
            style={{
              width: `${Math.min(100, item.score)}%`,
              backgroundColor: signalColor(item.score),
              boxShadow: `0 0 8px ${signalColor(item.score)}66`,
            }}
          />
        </div>
      </div>
    </div>
  );
}

export function RiskSignals() {
  const { snapshot } = useDashboardLive();
  const contributors = snapshot.risk.contributors
    .slice()
    .sort((a, b) => b.score - a.score);

  if (!contributors.length) return null;

  return (
    <div className="space-y-1.5">
      {contributors.map((item, i) => (
        <RiskSignalItem key={item.label} item={item} rank={i + 1} />
      ))}
    </div>
  );
}