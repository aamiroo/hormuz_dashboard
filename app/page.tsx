"use client";

import { useMemo, useRef, useState } from "react";
import {
  Anchor,
  BellRing,
  Clock,
  Radar,
  Radio,
  ShieldAlert,
  Target,
  X,
} from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { faIR } from "date-fns/locale";
import { KpiGrid } from "@/components/kpi/KpiGrid";
import { HormuzMap, type HormuzMapHandle } from "@/components/map/HormuzMap";
import { VolatilityChart } from "@/components/chart/VolatilityChart";
import { NewsFeed } from "@/components/news/NewsFeed";
import { MediaGallery } from "@/components/media/MediaGallery";
import { ExportButtons } from "@/components/export/ExportButtons";
import { StatusTicker } from "@/components/layout/StatusTicker";
import { useDashboardLive } from "@/components/providers/DashboardLiveProvider";
import { RiskCard } from "@/components/risk/RiskCard";
import { RiskSignals } from "@/components/risk/RiskSignals";
import { ScenarioCard } from "@/components/risk/ScenarioCard";
import { MarketInsightDrawer } from "@/components/market/MarketInsightDrawer";
import { ThemeToggle } from "@/components/theme/ThemeToggle";
import { KnowledgeSection } from "@/components/knowledge/KnowledgeSection";
import { SectionReveal } from "@/components/providers/SectionRevealProvider";
import { LocaleProvider, useLocale, type Locale } from "@/lib/i18n";
import type { KpiMetric, NewsItem } from "@/lib/types";
import { cn } from "@/lib/utils";

export default function DashboardPageWrapper() {
  return (
    <LocaleProvider>
      <DashboardPage />
    </LocaleProvider>
  );
}

function DashboardPage() {
  const { snapshot, connected } = useDashboardLive();
  const { locale, dir, setLocale, t } = useLocale();
  const [selectedMetric, setSelectedMetric] = useState<KpiMetric | null>(null);
  const [criticalOpen, setCriticalOpen] = useState(false);
  const mapRef = useRef<HormuzMapHandle | null>(null);
  const dashboardRef = useRef<HTMLElement | null>(null);

  const criticalItems = useMemo(
    () => snapshot.news.filter((n) => n.importance === "critical"),
    [snapshot.news],
  );

  const riskScore = snapshot.risk.score;
  const riskTone = riskScore <= 40 ? "low" : riskScore <= 70 ? "moderate" : "high";

  return (
    <main ref={dashboardRef} className="mx-auto max-w-[1480px] px-3 py-3 sm:px-5 sm:py-4 lg:px-7" dir={dir}>
      {/* Situation Bar */}
      <header className="dashboard-header sticky top-0 z-30 mb-4 sm:mb-5 safe-left">
        <img src="/hormuz-header.jpeg" alt="Strait of Hormuz — تنگه هرمز" className="header-bg" />
        <div className="header-overlay" />
        <div className="header-content flex items-center justify-between gap-3 px-4 py-2.5 sm:px-5 sm:py-3">
          <div className="flex items-center gap-3">
            <div className="brand-mark">
              <Radar className="h-[16px] w-[16px]" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="text-sm sm:text-[15px] font-black tracking-tight text-ink">
                  HORMUZ <span className="text-muted font-semibold">COMMAND</span>
                </h1>
                <span className={cn("live-pill", !connected && "live-pill--disconnected")}>
                  <span className="live-dot" /> {connected ? "LIVE" : "RECONNECTING"}
                </span>
              </div>
              <p className="hidden sm:block text-[10px] text-muted mt-0.5">{t("header.subtitle")}</p>
            </div>
          </div>
          <div className="hidden md:flex items-center gap-4">
            <div className={cn(
              "flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-mono font-bold tabular-nums",
              riskTone === "low" && "bg-positive-soft text-positive",
              riskTone === "moderate" && "bg-warning-soft text-warning",
              riskTone === "high" && "bg-negative-soft text-negative",
            )} dir="ltr">
              <ShieldAlert className="h-3 w-3" />{riskScore}
            </div>
            <div className="flex items-center gap-1.5 text-[10px] text-muted">
              <Anchor className="h-3 w-3 text-accent" />
              <span className="font-mono font-semibold text-ink tabular-nums" dir="ltr">{snapshot.vessels.features.length}</span>
              <span>{t("map.vessels")}</span>
            </div>
            <div className="flex items-center gap-1.5 text-[10px] text-muted">
              <Radio className="h-3 w-3 text-accent" />
              <span className="font-mono font-semibold text-ink tabular-nums" dir="ltr">{snapshot.news.length}</span>
            </div>
            <div className="flex items-center gap-1 text-[10px] text-muted-light">
              <Clock className="h-3 w-3" />
              <span className="font-mono" dir="ltr">{new Date(snapshot.generatedAt).toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" })}</span>
            </div>
          </div>
          <div className="flex items-center gap-1.5 sm:gap-2">
            {criticalItems.length > 0 && (
              <button onClick={() => setCriticalOpen(true)}
                className="flex items-center gap-1.5 rounded-full bg-negative-soft px-2.5 py-1 text-[10px] font-bold text-negative border border-negative/20 hover:bg-negative/15 transition-colors cursor-pointer">
                <BellRing className="h-3 w-3" /> {criticalItems.length}
              </button>
            )}
            <ExportButtons targetRef={dashboardRef} />
            <ThemeToggle />
            <button onClick={() => setLocale(locale === "fa" ? "en" : "fa")} className="icon-button text-[10px] font-mono font-bold">
              {locale === "fa" ? "EN" : "FA"}
            </button>
          </div>
        </div>
      </header>

      <StatusTicker />

      {/* Knowledge — بیشتر بدانید (top of dashboard) */}
      <SectionReveal><section className="mt-4 sm:mt-5"><KnowledgeSection /></section></SectionReveal>

      {/* KPI Strip */}
      <SectionReveal><section className="mt-4 sm:mt-5"><KpiGrid onSelect={setSelectedMetric} /></section></SectionReveal>

      {/* Map */}
      <SectionReveal><section className="mt-4 sm:mt-5"><div className="panel p-0 overflow-hidden h-[320px] sm:h-[400px] lg:h-[460px]"><HormuzMap events={snapshot.events} ref={mapRef} /></div></section></SectionReveal>

      {/* Risk Intelligence + Signals */}
      <SectionReveal><section className="mt-4 sm:mt-5 grid gap-4 lg:grid-cols-12">
        <div className="lg:col-span-7"><RiskCard /></div>
        {/* ScenarioCard — temporarily hidden */}
        {/* <div className="lg:col-span-4"><ScenarioCard /></div> */}
        <div className="lg:col-span-5">
          <div className="panel p-4 h-full">
            <div className="section-title mb-3"><span>{t("risk.signals")}</span></div>
            <RiskSignals />
          </div>
        </div>
      </section></SectionReveal>

      {/* Market Intelligence */}
      <SectionReveal><section className="mt-4 sm:mt-5 grid gap-4 lg:grid-cols-12">
        <div className="lg:col-span-8"><VolatilityChart /></div>
        <div className="lg:col-span-4"><MediaGallery /></div>
      </section></SectionReveal>

      {/* Intelligence Feed */}
      <SectionReveal><section className="mt-4 sm:mt-5">
        <NewsFeed maxItems={12} />
      </section></SectionReveal>

      {criticalOpen && (
        <CriticalNewsModal items={criticalItems} onClose={() => setCriticalOpen(false)} locale={locale} dir={dir} t={t} />
      )}
      {selectedMetric && (
        <MarketInsightDrawer metric={selectedMetric} series={snapshot.priceSeries} risk={snapshot.risk} onClose={() => setSelectedMetric(null)} />
      )}
    </main>
  );
}

function CriticalNewsModal({ items, onClose, locale, dir, t }: {
  items: NewsItem[]; onClose: () => void; locale: "fa" | "en"; dir: string; t: (key: string) => string;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4" onClick={onClose}>
      <div className="w-full max-w-lg rounded-xl border border-border bg-surface shadow-[0_8px_24px_rgba(0,0,0,.08),0_24px_64px_rgba(0,0,0,.06)]" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between border-b border-border px-4 py-3">
          <div className="flex items-center gap-2">
            <div className="grid h-7 w-7 place-items-center rounded-lg bg-negative-soft text-negative"><Target className="h-3.5 w-3.5" /></div>
            <div>
              <h3 className="text-sm font-bold text-ink">{t("news.modalTitle")}</h3>
              <p className="text-[10px] text-muted">{items.length}</p>
            </div>
          </div>
          <button onClick={onClose} className="icon-button" aria-label={t("modal.close")}><X className="h-4 w-4" /></button>
        </div>
        <div className="max-h-[calc(90dvh-64px)] space-y-2 overflow-y-auto p-3">
          {items.length === 0 && <div className="py-10 text-center text-xs text-muted">{t("critical.empty")}</div>}
          {items.map((item) => (
            <a key={item.id} href={item.url} target="_blank" rel="noreferrer"
              className="group block rounded-lg border border-negative/10 bg-negative/[.03] p-3 transition hover:border-negative/25 hover:bg-negative/[.06]">
              <div className="flex items-start gap-3">
                <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-negative animate-pulse" />
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold leading-5 text-ink group-hover:text-negative">
                    {item.lang === "en" ? (item.titleEn ?? item.titleFa) : item.titleFa}
                  </p>
                  <div className="mt-1 flex flex-wrap items-center gap-2 text-[9px] text-muted">
                    <span>{item.sourceFa}</span><span>\u00b7</span>
                    <span>{item.category ?? "News"}</span><span>\u00b7</span>
                    <span className="font-mono" dir="ltr">
                      {formatDistanceToNow(new Date(item.publishedAt), { addSuffix: true, locale: faIR })}
                    </span>
                  </div>
                </div>
              </div>
            </a>
          ))}
        </div>
      </div>
    </div>
  );
}
