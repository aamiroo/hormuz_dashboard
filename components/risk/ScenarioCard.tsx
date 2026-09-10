"use client";

import { useMemo, useState } from "react";
import { Activity } from "lucide-react";
import { useDashboardLive } from "@/components/providers/DashboardLiveProvider";
import { useLocale } from "@/lib/i18n";

function Slider({
  label,
  value,
  onChange,
}: {
  label: string;
  value: number;
  onChange: (v: number) => void;
}) {
  return (
    <label className="mt-3 block">
      <div className="mb-1.5 flex justify-between text-[10px] text-muted">
        <span>{label}</span>
        <span className="font-mono text-ink tabular-nums" dir="ltr">
          {value}
        </span>
      </div>
      <input
        type="range"
        min="0"
        max="100"
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full"
      />
    </label>
  );
}

export function ScenarioCard() {
  const { snapshot } = useDashboardLive();
  const { t } = useLocale();
  const [oilShock, setOilShock] = useState(0);
  const [shippingShock, setShippingShock] = useState(0);

  const base = snapshot.risk.score;
  const scenarioRisk = useMemo(
    () => Math.min(100, Math.round(base + oilShock * 0.18 + shippingShock * 0.22)),
    [base, oilShock, shippingShock],
  );

  return (
    <div className="panel p-5">
      <div className="flex items-start justify-between">
        <div>
          <p className="eyebrow">{t("scenario.title")}</p>
          <h3 className="mt-1 text-sm font-bold text-ink">{t("scenario.heading")}</h3>
        </div>
        <div className="grid h-8 w-8 place-items-center rounded-lg bg-accent-soft text-accent border border-accent/15">
          <Activity className="h-4 w-4" />
        </div>
      </div>
      <p className="mt-2 text-[10px] leading-5 text-muted/70">
        {t("scenario.disclaimer")}
      </p>
      <Slider label={t("scenario.oilShock")} value={oilShock} onChange={setOilShock} />
      <Slider label={t("scenario.shippingShock")} value={shippingShock} onChange={setShippingShock} />
      <div className="mt-3 rounded-lg border border-border bg-surface-2 p-4">
        <div className="flex items-end justify-between gap-3">
          <div>
            <p className="text-[9px] text-muted/60">{t("scenario.base")}</p>
            <p className="font-mono text-base font-bold text-ink tabular-nums" dir="ltr">
              {base}
            </p>
          </div>
          <div className="text-center">
            <p className="text-[9px] text-muted/60">{t("scenario.projected")}</p>
            <p className="font-mono text-xl font-black text-accent-warm tabular-nums" dir="ltr">
              {scenarioRisk}
            </p>
          </div>
          <div className="text-left">
            <p className="text-[9px] text-muted/60">{t("change")}</p>
            <p className="font-mono text-xs font-bold text-down tabular-nums" dir="ltr">
              +{scenarioRisk - base}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}