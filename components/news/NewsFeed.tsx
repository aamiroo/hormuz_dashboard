"use client";

import { useMemo, useState } from "react";
import { ExternalLink, Filter, Radio } from "lucide-react";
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
      result = catFilter === "critical" ? result.filter((x) => x.importance === "critical") : result.filter((x) => x.category === catFilter);
    }
    return result;
  }, [data, langFilter, catFilter]);

  if (isLoading) return <div className="panel p-4" dir={dir}><div className="mb-3 text-[11px] text-muted">{t("news.loading")}</div><div className="space-y-2">{Array.from({length:5}).map((_,i)=><div key={i} className="h-16 animate-pulse rounded-[8px] bg-surface-2" />)}</div></div>;
  if (isError) return <div className="panel p-4" dir={dir}><div className="rounded-[8px] border border-negative/30 bg-negative-soft p-4 text-sm text-negative">{t("news.error")}</div></div>;

  const faCount = (data?.data ?? []).filter((x) => x.lang === "fa").length;
  const enCount = (data?.data ?? []).filter((x) => x.lang === "en").length;

  return (
    <div className="panel p-4 sm:p-5" dir={dir}>
      <div className="mb-4 flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Radio className="h-4 w-4 text-muted-light" />
            <h3 className="text-[15px] font-medium text-ink">{t("news.title")}</h3>
          </div>
          <p className="mt-2 text-[11px] text-muted">
            {t("news.subtitle")} <span className="font-mono text-muted-light" dir="ltr">FA {faCount} / EN {enCount}</span>
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="segmented">
            {LANG_KEYS.map((x) => <button key={x} onClick={() => setLangFilter(x)} className={cn("range-button", langFilter === x && "active")}>{t(LANG_LABELS[x])}</button>)}
          </div>
          <div className="segmented">
            {CAT_KEYS.map((x) => <button key={x} onClick={() => setCatFilter(x)} className={cn("range-button", catFilter === x && "active")}>{t(CAT_LABELS[x])}</button>)}
          </div>
        </div>
      </div>

      <div className="space-y-2">
        {items.slice(0, maxItems).map((item) => <NewsItemRow key={item.id} item={item} dir={dir} locale={locale} />)}
      </div>

      {!items.length && (
        <div className="py-10 text-center text-xs text-muted">
          <Filter className="mx-auto mb-2 h-4 w-4 text-muted-light" />
          {t("news.empty")}
        </div>
      )}
      {data?.stale && <p className="mt-3 text-[11px] text-warning">{t("news.stale")}</p>}
    </div>
  );
}

function NewsItemRow({ item, dir, locale }: { item: NewsItem; dir: Dir; locale: Locale }) {
  const dot = item.importance === "critical" ? "bg-negative" : item.importance === "high" ? "bg-warning" : "bg-accent";
  return (
    <a href={item.url} target="_blank" rel="noreferrer" dir={dir} className="group block rounded-[8px] border border-border-subtle bg-surface-2/40 p-3 transition-colors duration-150 hover:border-border hover:bg-surface-2">
      <div className="flex items-start gap-3">
        <div className={cn("mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full", dot)} />
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-3">
            <p className="text-[13px] font-medium leading-5 text-ink">{item.lang === "en" ? (item.titleEn ?? item.titleFa) : item.titleFa}</p>
            <ExternalLink className="mt-0.5 h-3.5 w-3.5 shrink-0 text-muted-light transition-colors duration-150 group-hover:text-ink-secondary" />
          </div>
          <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-[10px] text-muted">
            <span>{item.sourceFa}</span>
            <span className="text-border">/</span>
            <span dir="ltr">{item.category ?? "News"}</span>
            {item.lang && <><span className="text-border">/</span><span dir="ltr" className="font-mono text-muted-light">{item.lang === "fa" ? "FA" : "EN"}</span></>}
            <span className="text-border">/</span>
            <span className="font-mono">{formatDistanceToNow(new Date(item.publishedAt), { addSuffix: true, locale: locale === "fa" ? faIR : enUS })}</span>
          </div>
        </div>
      </div>
    </a>
  );
}
