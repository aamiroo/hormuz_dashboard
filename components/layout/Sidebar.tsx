"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Compass,
  Gauge,
  LineChart,
  Map as MapIcon,
  Newspaper,
  ShieldAlert,
  X,
} from "lucide-react";
import { useDashboardLive } from "@/components/providers/DashboardLiveProvider";
import { useLocale } from "@/lib/i18n";
import { cn } from "@/lib/utils";

interface SidebarProps {
  open: boolean;
  onClose: () => void;
}

const NAV_ITEMS = [
  { id: "sec-overview", key: "nav.overview", Icon: Gauge },
  { id: "sec-map", key: "nav.map", Icon: MapIcon },
  { id: "sec-risk", key: "nav.risk", Icon: ShieldAlert },
  { id: "sec-market", key: "nav.market", Icon: LineChart },
  { id: "sec-news", key: "nav.intel", Icon: Newspaper },
  { id: "sec-knowledge", key: "nav.knowledge", Icon: Compass },
] as const;

function fmtTime(iso: string, locale: "fa" | "en") {
  if (!iso || iso.startsWith("1970")) return "—";
  return new Intl.DateTimeFormat(locale === "fa" ? "fa-IR" : "en-US", {
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(iso));
}

export function Sidebar({ open, onClose }: SidebarProps) {
  const { snapshot, connected } = useDashboardLive();
  const { t, locale, dir } = useLocale();
  const [active, setActive] = useState<string>("sec-overview");

  /* ── Highlight the section currently crossing the viewport centre ── */
  useEffect(() => {
    const sections = NAV_ITEMS.map((n) => document.getElementById(n.id)).filter(
      (el): el is HTMLElement => !!el,
    );
    if (!sections.length) return;
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) setActive(entry.target.id);
        }
      },
      { rootMargin: "-42% 0px -52% 0px", threshold: 0 },
    );
    sections.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);

  const goTo = (id: string) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
    onClose();
  };

  const services = useMemo(() => {
    const { status } = snapshot;
    return [
      { key: "status.market", value: status.market, ts: snapshot.kpis[0]?.updatedAt ?? snapshot.generatedAt },
      { key: "status.ais", value: status.ais, ts: snapshot.vessels.meta.updatedAt },
      { key: "status.news", value: status.news, ts: snapshot.generatedAt },
      { key: "status.risk", value: status.risk, ts: snapshot.risk.updatedAt },
      { key: "WS", value: connected ? "LIVE" : "OFFLINE", ts: snapshot.generatedAt },
    ];
  }, [snapshot, connected]);

  const fleet = useMemo(() => {
    const features = snapshot.vessels.features;
    const count = (types: string[]) =>
      features.filter((v) => types.includes(v.properties.vesselType)).length;
    const rows = [
      { label: t("map.tanker"), n: count(["oil_tanker", "lng_carrier"]), color: "#f97316" },
      { label: t("map.cargo"), n: count(["cargo", "container"]), color: "#d3a95c" },
      { label: t("map.passenger"), n: count(["passenger"]), color: "#a855f7" },
      { label: t("map.fishing"), n: count(["fishing"]), color: "#4bb98a" },
      { label: t("map.military"), n: count(["military"]), color: "#e2685a" },
    ];
    const max = Math.max(1, ...rows.map((r) => r.n));
    return { rows, max, total: features.length };
  }, [snapshot.vessels, t]);

  return (
    <>
      <div className={cn("nav-overlay", open && "is-open")} onClick={onClose} aria-hidden />

      <aside
        dir={dir}
        className={cn("app-sidebar", open && "is-open")}
        aria-label={t("sidebar.nav")}
      >
        {/* Rail head (visible when used as mobile drawer) */}
        <div className="flex items-center justify-between xl:hidden">
          <span className="eyebrow">{t("sidebar.nav")}</span>
          <button className="icon-button" onClick={onClose} aria-label={t("sidebar.close")}>
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Navigation */}
        <div className="sidebar-group">
          <span className="nav-label">{t("sidebar.nav")}</span>
          {NAV_ITEMS.map(({ id, key, Icon }) => (
            <button
              key={id}
              onClick={() => goTo(id)}
              className={cn("nav-item", active === id && "is-active")}
              aria-current={active === id ? "true" : undefined}
            >
              <Icon className="h-4 w-4" />
              <span className="truncate">{t(key)}</span>
              {id === "sec-map" && fleet.total > 0 && (
                <span className="nav-count" dir="ltr">{fleet.total}</span>
              )}
              {id === "sec-news" && snapshot.news.length > 0 && (
                <span className="nav-count" dir="ltr">{snapshot.news.length}</span>
              )}
            </button>
          ))}
        </div>

        {/* System status */}
        <div className="sidebar-card">
          <div className="sidebar-card-title">
            <span>{t("sidebar.system")}</span>
            <span
              className={cn(
                "inline-flex items-center gap-1.5 font-mono",
                connected ? "text-up" : "text-warning",
              )}
              dir="ltr"
            >
              <span className={cn("svc-dot", connected ? "svc-dot--live" : "svc-dot--warn")} />
              {connected ? "LIVE" : "SYNC"}
            </span>
          </div>
          {services.map((s) => {
            const dot =
              s.value === "LIVE" || s.value === "CONNECTED"
                ? "svc-dot--live"
                : s.value === "DEGRADED" || s.value === "RECONNECTING"
                  ? "svc-dot--warn"
                  : "svc-dot--down";
            return (
              <div key={s.key} className="svc-row">
                <span className={cn("svc-dot", dot)} />
                <span className="svc-name">{s.key === "WS" ? "WebSocket" : t(s.key)}</span>
                <span className="svc-time" dir="ltr">{fmtTime(s.ts, locale)}</span>
              </div>
            );
          })}
        </div>

        {/* Fleet composition */}
        <div className="sidebar-card">
          <div className="sidebar-card-title">
            <span>{t("sidebar.fleet")}</span>
            <span className="font-mono text-ink" dir="ltr">{fleet.total}</span>
          </div>
          {fleet.rows.map((row) => (
            <div key={row.label} className="fleet-row">
              <span className="fleet-name truncate">{row.label}</span>
              <span className="fleet-bar" dir="ltr">
                <i style={{ width: `${(row.n / fleet.max) * 100}%`, background: `linear-gradient(90deg, ${row.color}55, ${row.color})` }} />
              </span>
              <span className="fleet-val">{row.n}</span>
            </div>
          ))}
        </div>

        <p className="sidebar-foot">{t("footer.data")}</p>
      </aside>
    </>
  );
}
