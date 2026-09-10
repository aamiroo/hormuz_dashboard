"use client";

import { ExternalLink, Newspaper } from "lucide-react";
import { useNews } from "@/hooks/useNews";
import { useLocale } from "@/lib/i18n";

export function MediaGallery() {
  const { data } = useNews();
  const { t } = useLocale();
  const items = data?.data.slice(0, 5) ?? [];

  return (
    <div className="panel p-5">
      <div className="mb-4 flex items-center justify-between">
        <h3 className="text-sm font-semibold text-ink">{t("media.title")}</h3>
        <div className="grid h-8 w-8 place-items-center rounded-lg bg-accent-soft text-accent border border-accent/15">
          <Newspaper className="h-4 w-4" />
        </div>
      </div>
      <div className="space-y-2">
        {items.length ? items.map((item) => (
          <a key={item.id} href={item.url} target="_blank" rel="noreferrer" className="block rounded-xl border border-border/50 p-3 transition-all duration-200 hover:border-accent/30 hover:bg-[var(--accent-soft)] hover:shadow-sm">
            <div className="flex items-start gap-2">
              <ExternalLink className="mt-0.5 h-3.5 w-3.5 shrink-0 text-muted" />
              <div className="min-w-0">
                <p className="line-clamp-2 text-xs leading-5 text-ink">{item.lang === "en" ? (item.titleEn ?? item.titleFa) : item.titleFa}</p>
                <p className="mt-1 text-[10px] text-muted">{item.sourceFa} · {item.category ?? "News"}</p>
              </div>
            </div>
          </a>
        )) : <p className="py-8 text-center text-xs text-muted">{t("media.waiting")}</p>}
      </div>
    </div>
  );
}
