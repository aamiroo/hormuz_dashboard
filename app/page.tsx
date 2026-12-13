"use client";

import { useMemo, useRef, useState } from "react";
import {
  Anchor,
  BellRing,
  Clock,
  Menu,
  Radar,
  Radio,
  ShieldAlert,
  Target,
  X,
} from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { faIR, enUS } from "date-fns/locale";
import { KpiGrid } from "@/components/kpi/KpiGrid";
import { HormuzMap, type HormuzMapHandle } from "@/components/map/HormuzMap";
import { VolatilityChart } from "@/components/chart/VolatilityChart";
import { NewsFeed } from "@/components/news/NewsFeed";
import { MediaGallery } from "@/components/media/MediaGallery";
import { ExportButtons } from "@/components/export/ExportButtons";
import { StatusTicker } from "@/components/layout/StatusTicker";
import { Sidebar } from "@/components/layout/Sidebar";
import { useDashboardLive } from "@/components/providers/DashboardLiveProvider";
import { RiskCard } from "@/components/risk/RiskCard";
import { RiskSignals } from "@/components/risk/RiskSignals";
import { ScenarioCard } from "@/components/risk/ScenarioCard";
import { MarketInsightDrawer } from "@/components/market/MarketInsightDrawer";
import { ThemeToggle } from "@/components/theme/ThemeToggle";
import { KnowledgeSection } from "@/components/knowledge/KnowledgeSection";
import { SectionReveal } from "@/components/providers/SectionRevealProvider";
import { LocaleProvider, useLocale, type Dir, type Locale } from "@/lib/i18n";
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
  const [navOpen, setNavOpen] = useState(false);
  const mapRef = useRef<HormuzMapHandle | null>(null);
  const dashboardRef = useRef<HTMLElement | null>(null);

  const criticalItems = useMemo(
    () => snapshot.news.filter((n) => n.importance === "critical"),
    [snapshot.news],
  );

  const riskScore = snapshot.risk.score;
  const riskTone = riskScore <= 40 ? "low" : riskScore <= 70 ? "moderate" : "high";
  // Use Intl.DateTimeFormat with explicit locale to avoid SSR/hydration mismatch
  const clock = snapshot.generatedAt
    ? (new Date(snapshot.generatedAt).toLocaleTimeString("en-US", {
        hour: "2-digit",
        minute: "2-digit",
      }) as string)
    : "—";

  return (
    <main ref={dashboardRef} className="app-shell" dir={dir}>
      {/* ═══ Command bar ═══ */}
      <header className="dashboard-header safe-left">
        <img src="/pic-hormuz-header.png" alt="Strait of Hormuz — تنگه هرمز" className="header-bg header-bg--gulf" />
        <div className="header-overlay" />
        <div className="header-content">
          <div className="header-brand">
            <button
              className="nav-toggle icon-button"
              onClick={() => setNavOpen((v) => !v)}
              aria-label={t("sidebar.nav")}
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="brand-mark">
              <Radar className="h-[17px] w-[17px]" />
            </div>
            <div className="min-w-0">
              <div className="brand-line">
                <h1 className="brand-title">
                  HORMUZ <span>COMMAND</span>
                </h1>
                <span className={cn("live-pill", !connected && "live-pill--disconnected")}>
                  <span className={cn("live-dot", connected && "radar-ping")} /> {connected ? "LIVE" : "RECONNECTING"}
                </span>
              </div>
              <p className="brand-sub">{t("header.subtitle")}</p>
            </div>
          </div>

          {/* Instruments */}
          <div className="header-stats">
            <div className="stat-chip stat-chip--risk" title={t("status.risk")}>
              <ShieldAlert className="h-3.5 w-3.5" />
              <b
                dir="ltr"
                className={cn(
                  riskTone === "low" && "text-up",
                  riskTone === "moderate" && "text-warning",
                  riskTone === "high" && "text-down",
                )}
              >
                {riskScore}
              </b>
              <span>{t("status.risk")}</span>
            </div>
            <div className="stat-chip" title={t("map.vessels")}>
              <Anchor className="h-3.5 w-3.5" />
              <b dir="ltr">{snapshot.vessels.features.length}</b>
              <span>{t("map.vessels")}</span>
            </div>
            <div className="stat-chip" title={t("status.news")}>
              <Radio className="h-3.5 w-3.5" />
              <b dir="ltr">{snapshot.news.length}</b>
              <span>{t("status.news")}</span>
            </div>
            <div className="stat-chip" title={t("chart.live")}>
              <Clock className="h-3.5 w-3.5" />
              <b dir="ltr">{clock}</b>
            </div>
          </div>

          {/* Actions */}
          <div className="header-actions">
            {criticalItems.length > 0 && (
              <button
                onClick={() => setCriticalOpen(true)}
                className="alert-pill"
                title={t("header.critical")}
              >
                <BellRing className="h-3.5 w-3.5" /> {criticalItems.length}
              </button>
            )}
            <ExportButtons mapRef={mapRef} dashboardRef={dashboardRef} />
            <ThemeToggle />
            <button
              onClick={() => setLocale(locale === "fa" ? "en" : "fa")}
              className="icon-button text-[10px] font-mono font-bold"
              aria-label={locale === "fa" ? "English" : "فارسی"}
            >
              {locale === "fa" ? "EN" : "FA"}
            </button>
          </div>
        </div>
      </header>

      <div className="app-body">
        <Sidebar open={navOpen} onClose={() => setNavOpen(false)} />

        <div className="app-content">
          <StatusTicker />

          {/* Market pulse */}
          <SectionReveal>
            <section id="sec-overview" className="section-block">
              <div className="section-head">
                <div className="section-head-text">
                  <span className="eyebrow">{t("stat.iranMarket")}</span>
                  <h2 className="section-heading">{t("chart.pulse")}</h2>
                </div>
                <div className="head-rule" />
                <p className="section-head-meta">{t("stat.kpiHint")}</p>
              </div>
              <KpiGrid onSelect={setSelectedMetric} />
            </section>
          </SectionReveal>

          {/* Map — the centre of gravity */}
          <SectionReveal>
            <section id="sec-map" className="section-block">
              <div className="section-head">
                <div className="section-head-text">
                  <span className="eyebrow">{t("map.liveView")}</span>
                  <h2 className="section-heading">{t("map.hormuz")}</h2>
                </div>
                <div className="head-rule" />
                <p className="section-head-meta">
                  <span className="font-mono" dir="ltr">
                    {snapshot.vessels.features.length}
                  </span>
                  <span>{t("map.vessels")}</span>
                  <span className="text-border">·</span>
                  <span>{t("map.zoomHint")}</span>
                </p>
              </div>
              <div className="map-frame h-[340px] sm:h-[440px] lg:h-[540px] xl:h-[580px]">
                <HormuzMap events={snapshot.events} ref={mapRef} />
                <div className="pointer-events-none absolute inset-x-0 top-0 z-[6] flex items-start justify-between p-3 sm:p-4">
                  <div className="font-mono text-[9px] leading-4 tracking-[0.08em] text-[rgba(255,120,126,0.62)]">
                    <div dir="ltr">SECTOR: HORMUZ / PG</div>
                    <div dir="ltr">MODE: AIS SURVEILLANCE</div>
                  </div>
                  <div className="text-end font-mono text-[9px] leading-4 tracking-[0.08em] text-[rgba(255,120,126,0.42)]">
                    <div dir="ltr">26.5N 56.3E</div>
                    <div dir="ltr">GRID ACTIVE // TRACKING</div>
                  </div>
                </div>
                <div className="pointer-events-none absolute inset-0 z-[6]" aria-hidden>
                  <div className="scan-line absolute inset-x-0 top-0 h-full"><div className="scan-line-bar" /></div>
                  <div className="absolute left-1/2 top-1/2 h-20 w-20 -translate-x-1/2 -translate-y-1/2 opacity-35">
                    <div className="absolute inset-0 border border-[color:color-mix(in_srgb,var(--accent)_35%,transparent)] rounded-full" />
                    <div className="absolute left-1/2 top-0 h-full w-px -translate-x-1/2 bg-[color:color-mix(in_srgb,var(--accent)_20%,transparent)]" />
                    <div className="absolute top-1/2 left-0 h-px w-full -translate-y-1/2 bg-[color:color-mix(in_srgb,var(--accent)_20%,transparent)]" />
                  </div>
                </div>
              </div>
            </section>
          </SectionReveal>

          {/* Risk intelligence */}
          <SectionReveal>
            <section id="sec-risk" className="section-block grid gap-4 lg:grid-cols-12">
              <div className="lg:col-span-7">
                <RiskCard />
              </div>
              {/* ScenarioCard — temporarily hidden */}
              {/* <div className="lg:col-span-4"><ScenarioCard /></div> */}
              <div className="lg:col-span-5">
                <div className="panel p-4 h-full">
                  <div className="section-title mb-3">
                    <span>{t("risk.signals")}</span>
                  </div>
                  <RiskSignals />
                </div>
              </div>
            </section>
          </SectionReveal>

          {/* Market intelligence */}
          <SectionReveal>
            <section id="sec-market" className="section-block grid gap-4 lg:grid-cols-12">
              <div className="lg:col-span-8">
                <VolatilityChart />
              </div>
              <div className="lg:col-span-4">
                <MediaGallery />
              </div>
            </section>
          </SectionReveal>

          {/* Intelligence feed */}
          <SectionReveal>
            <section id="sec-news" className="section-block">
              <NewsFeed maxItems={12} />
            </section>
          </SectionReveal>

          {/* Strategic gateway — knowledge briefing */}
          <SectionReveal>
            <section id="sec-knowledge" className="section-block">
              <KnowledgeSection />
            </section>
          </SectionReveal>
        </div>
      </div>

      {criticalOpen && (
        <CriticalNewsModal
          items={criticalItems}
          onClose={() => setCriticalOpen(false)}
          locale={locale}
          dir={dir}
          t={t}
        />
      )}
      {selectedMetric && (
        <MarketInsightDrawer
          metric={selectedMetric}
          series={snapshot.priceSeries}
          risk={snapshot.risk}
          onClose={() => setSelectedMetric(null)}
        />
      )}
    </main>
  );
}

function CriticalNewsModal({ items, onClose, locale, dir, t }: {
  items: NewsItem[]; onClose: () => void; locale: Locale; dir: Dir; t: (key: string) => string;
}) {
  return (
    <div className="modal-backdrop" onClick={onClose} role="dialog" aria-modal="true">
      <div className="modal-card" onClick={(e) => e.stopPropagation()} dir={dir}>
        <div className="modal-head">
          <div className="flex items-center gap-3">
            <div className="grid h-9 w-9 place-items-center rounded-[10px] bg-negative-soft text-negative ring-1 ring-inset ring-negative/25">
              <Target className="h-4 w-4" />
            </div>
            <div>
              <span className="eyebrow">{t("news.title")}</span>
              <h3 className="mt-1 text-sm font-bold text-ink">{t("news.modalTitle")}</h3>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <span className="rounded-full bg-negative-soft px-2.5 py-1 font-mono text-[10px] font-bold text-negative" dir="ltr">
              {items.length}
            </span>
            <button onClick={onClose} className="icon-button" aria-label={t("modal.close")}>
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
        <div className="max-h-[calc(90dvh-84px)] space-y-2 overflow-y-auto p-3">
          {items.length === 0 && (
            <div className="py-10 text-center text-xs text-muted">{t("critical.empty")}</div>
          )}
          {items.map((item) => (
            <a
              key={item.id}
              href={item.url}
              target="_blank"
              rel="noreferrer"
              dir={dir}
              className="group block rounded-xl border border-border bg-surface-2/60 p-3.5 transition hover:border-negative/35 hover:bg-negative/[.05]"
            >
              <div className="flex items-start gap-3">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-negative" />
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold leading-6 text-ink group-hover:text-negative">
                    {item.lang === "en" ? (item.titleEn ?? item.titleFa) : item.titleFa}
                  </p>
                  <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[10px] text-muted">
                    <span>{item.sourceFa}</span>
                    <span className="text-border">·</span>
                    <span>{item.category ?? "News"}</span>
                    <span className="text-border">·</span>
                    <span className="font-mono">
                      {item.publishedAt && item.publishedAt !== "0001-01-01T00:00:00.000Z"
                        ? formatDistanceToNow(new Date(item.publishedAt), { addSuffix: true, locale: locale === "fa" ? faIR : enUS })
                        : "—"
                      }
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