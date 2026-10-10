"use client";

import type { KpiMetric } from "@/lib/types";
import { usePrices } from "@/hooks/usePrices";
import { useLocale } from "@/lib/i18n";
import { KpiCard } from "./KpiCard";

function KpiSkeleton() {
  return <div className="h-[104px] animate-pulse rounded-[14px] border border-border/60 bg-surface sm:h-[128px]" />;
}

export function KpiGrid({ onSelect }: { onSelect?: (metric: KpiMetric) => void }) {
  const { data, isLoading, isError } = usePrices();
  const { t } = useLocale();
  if (isLoading)
    return (
      <div className="grid grid-cols-2 items-stretch gap-3 sm:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-7">
        {Array.from({ length: 7 }).map((_, i) => (
          <KpiSkeleton key={i} />
        ))}
      </div>
    );
  if (isError || !data)
    return (
      <div className="rounded-xl border border-down/30 bg-negative-soft p-4 text-sm text-down">
        {t("kpi.error")}
      </div>
    );
  return (
    <div>
      <div className="grid grid-cols-2 items-stretch gap-3 sm:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-7">
        {data.kpis.data.map((metric) => (
          <button key={metric.id} onClick={() => onSelect?.(metric)} className="text-start">
            <KpiCard metric={metric} interactive />
          </button>
        ))}
      </div>
      {data.kpis.stale && <p className="mt-2 text-xs text-oil">{t("kpi.stale")}</p>}
    </div>
  );
}
