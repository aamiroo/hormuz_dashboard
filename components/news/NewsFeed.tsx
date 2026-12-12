"use client";

import { useMemo, useState } from "react";
import { ExternalLink, Filter, Quote, Radio } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { faIR, enUS } from "date-fns/locale";
import { useNews } from "@/hooks/useNews";
import { useLocale, type Dir, type Locale } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import type { NewsItem } from "@/lib/types";

type LangFilter = "all" | "fa" | "en";
type CatFilter = "all" | "critical" | "Energy" | "Shipping" | "Security" | "Markets" | "Geopolitics";

const LANG_KEYS: LangFilter[] = ["all", "fa", "en"];
const CAT_KEYS: CatFilter[] = ["all", "critical", "Energy", "Shipping", "Security", "Markets", "Geopolitics"];
const LANG_LABELS: Record<LangFilter, string> = { all: "news.filterAll", fa: "news.filterFA", en: "news.filterEN" };
const CAT_LABELS: Record<CatFilter, string> = { all: "news.filterAll", critical: "news.filterCritical", Energy: "Energy", Shipping: "Shipping", Security: "Security", Markets: "Markets", Geopolitics: "Geopolitics" };

export function NewsFeed({ maxItems = 15 }: { maxItems?: number }) {
  const { data, isLoading, isError } = useNews();
  const { locale, dir, t } = useLocale();
  const [langFilter, setLangFilter] = useState<LangFilter>("all");
  const [catFilter, setCatFilter] = useState<CatFilter>("all");

  const items = useMemo(() => {
    const source = data?.data ?? [];
    let result = source;
    if (langFilter === "fa") result = result.filter((x) => x.lang === "fa");
    else if (langFilter === "en") result = result.filter((x) => x.lang === "en");
    if (catFilter !== "all") {
      result = catFilter === "critical"
        ? result.filter((x) => x.importance === "critical")
        : result.filter((x) => x.category === catFilter);
    }
    return result;
  }, [data, langFilter, catFilter]);

  if (isLoading) return <div className="panel p-4" dir={dir}><div className="mb-3 text-[11px] text-muted">{t("news.loading")}</div><div className="space-y-3">{Array.from({length:5}).map((_,i)=><div key={i} className="h-16 animate-pulse rounded-xl bg-bg" />)}</div></div>;
  if (isError) return <div className="panel p-4" dir={dir}><div className="rounded-xl border border-down/30 bg-down/5 p-4 text-sm text-down">{t("news.error")}</div></div>;

  const faCount = (data?.data ?? []).filter((x) => x.lang === "fa").length;
  const enCount = (data?.data ?? []).filter((x) => x.lang === "en").length;

  return <div className="panel p-4" dir={dir}>
    <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
      <div>
        <div className="flex items-center gap-2"><Radio className="h-4 w-4 text-accent" /><h3 className="text-sm font-bold text-ink">{t("news.title")}</h3></div>
        <p className="mt-1 text-[10px] text-muted">
          {t("news.subtitle")} — <span dir="ltr">FA({faCount}) / EN({enCount})</span>
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-1.5">
        <div className="flex items-center gap-0.5 rounded-lg border border-border bg-surface-2 p-0.5">
          {LANG_KEYS.map((x) => <button key={x} onClick={() => setLangFilter(x)} className={cn("range-button text-[10px]", langFilter === x && "active")}>{t(LANG_LABELS[x])}</button>)}
        </div>
        <div className="flex items-center gap-0.5 rounded-lg border border-border bg-surface-2 p-0.5">
          {CAT_KEYS.map((x) => <button key={x} onClick={() => setCatFilter(x)} className={cn("range-button text-[10px]", catFilter === x && "active")}>{t(CAT_LABELS[x])}</button>)}
        </div>
      </div>
    </div>
    <div className="space-y-2">{items.slice(0,maxItems).map((item)=><NewsItemRow key={item.id} item={item} dir={dir} locale={locale} />)}</div>
    {!items.length && <div className="py-10 text-center text-xs text-muted"><Filter className="mx-auto mb-2 h-5 w-5" />{t("news.empty")}</div>}
    {data?.stale && <p className="mt-3 text-[10px] text-oil">{t("news.stale")}</p>}
  </div>;
}

/** Alignment always follows the platform direction; Latin-only fragments keep dir="ltr" so bidi neutrals don't reorder them. */
function NewsItemRow({ item, dir, locale }: { item: NewsItem; dir: Dir; locale: Locale }) {
  const dot = item.importance === "critical" ? "bg-down" : item.importance === "high" ? "bg-oil" : "bg-accent";
  return (
    <a href={item.url} target="_blank" rel="noreferrer" dir={dir} className="group block rounded-xl border border-border/50 p-3 transition-all duration-200 hover:border-accent/30 hover:bg-[var(--accent-soft)] hover:shadow-sm">
      <div className="flex items-start gap-3">
        <div className={cn("mt-1 h-2 w-2 shrink-0 rounded-full", dot)} />
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <p className="text-xs font-semibold leading-5 text-ink group-hover:text-accent">{item.lang === "en" ? (item.titleEn ?? item.titleFa) : item.titleFa}</p>
            <ExternalLink className="h-3.5 w-3.5 shrink-0 text-muted group-hover:text-accent" />
          </div>
          <div className="mt-1 flex flex-wrap items-center gap-2 text-[9px] text-muted">
            <span>{item.sourceFa}</span>
            <span className="text-border">•</span>
            <span dir="ltr">{item.category ?? "News"}</span>
            <span className="text-border">•</span>
            {item.lang && <span dir="ltr" className={cn("rounded px-1.5 py-0.5 text-[8px] font-semibold", item.lang === "fa" ? "bg-accent/10 text-accent" : "bg-positive/10 text-positive")}>{item.lang === "fa" ? "FA" : "EN"}</span>}
            <span className="font-mono">{formatDistanceToNow(new Date(item.publishedAt), { addSuffix: true, locale: locale === "fa" ? faIR : enUS })}</span>
            {item.isOfficialQuote && <Quote className="h-3 w-3 text-accent" />}
          </div>
        </div>
      </div>
    </a>
  );
}
