"use client";

import { ExternalLink, X } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { faIR } from "date-fns/locale";
import type { NewsItem } from "@/lib/types";
import { useLocale } from "@/lib/i18n";
import { cn } from "@/lib/utils";

interface CriticalNewsModalProps {
  open: boolean;
  items: NewsItem[];
  onClose: () => void;
}

export function CriticalNewsModal({ open, items, onClose }: CriticalNewsModalProps) {
  const { t, locale } = useLocale();
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center p-3 sm:items-center" role="dialog" aria-modal="true">
      <button className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose} aria-label={t("modal.ariaClose")} />
      <div className="relative z-10 max-h-[90dvh] w-full max-w-lg overflow-hidden rounded-2xl border border-glass-border bg-surface shadow-2xl safe-bottom" dir={locale === "fa" ? "rtl" : "ltr"}>
        <div className="flex items-center justify-between border-b border-border/50 px-3 py-2.5 sm:px-4 sm:py-3">
          <div>
            <h3 className="text-sm font-bold text-ink">{t("news.modalTitle")}</h3>
            <p className="mt-0.5 text-[10px] text-muted">
              {t("critical.count", { n: items.length.toLocaleString(locale === "fa" ? "fa-IR" : "en-US") })}
            </p>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-muted transition hover:bg-bg hover:text-ink"
            aria-label={t("modal.ariaClose")}
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-[calc(90dvh-64px)] space-y-2 overflow-y-auto p-3">
          {items.length === 0 && (
            <div className="py-10 text-center text-xs text-muted">
              {t("critical.empty")}
            </div>
          )}
          {items.map((item) => (
            <a
              key={item.id}
              href={item.url}
              target="_blank"
              rel="noreferrer"
              className="group block rounded-lg border border-down/15 bg-down/5 p-3 transition hover:border-down/30"
            >
              <div className="flex items-start gap-3">
                <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-down" />
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-xs font-semibold leading-5 text-ink group-hover:text-down">
                      {item.lang === "en" ? (item.titleEn ?? item.titleFa) : item.titleFa}
                    </p>
                    <ExternalLink className="h-3.5 w-3.5 shrink-0 text-muted" />
                  </div>
                  <div className="mt-1 flex flex-wrap items-center gap-2 text-[9px] text-muted">
                    <span>{item.sourceFa}</span>
                    <span>•</span>
                    <span>{item.category ?? "News"}</span>
                    <span>•</span>
                    {item.lang && <span className={`rounded px-1 py-0.5 text-[8px] font-semibold ${item.lang === "fa" ? "bg-strait/10 text-strait" : "bg-oil/10 text-oil"}`}>{item.lang === "fa" ? "FA" : "EN"}</span>}
                    <span className="font-mono" dir="ltr">
                      {item.publishedAt && item.publishedAt !== "0001-01-01T00:00:00.000Z"
                        ? formatDistanceToNow(new Date(item.publishedAt), {
                            addSuffix: true,
                            locale: faIR,
                          })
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
