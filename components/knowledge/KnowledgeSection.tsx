"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Navigation, ChevronLeft, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { useLocale } from "@/lib/i18n";

/* ── Lightweight Markdown → HTML ── */
function md(src: string): string {
  let html = src
    .replace(/^### (.+)$/gm, '<h3>$1</h3>')
    .replace(/^## (.+)$/gm, '<h2>$1</h2>')
    .replace(/^---$/gm, '<hr />')
    .replace(/^> (.+)$/gm, '<blockquote>$1</blockquote>')
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.+?)\*/g, '<em>$1</em>')
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2" target="_blank" rel="noreferrer">$1</a>')
    .replace(/^\d+\. (.+)$/gm, '<li class="md-ol">$1</li>')
    .replace(/^[-•] (.+)$/gm, '<li class="md-ul">$1</li>');
  html = html.replace(/((?:<li class="md-ol">[\s\S]*?<\/li>\n?)+)/g, (m) =>
    '<ol>' + m.replace(/ class="md-ol"| class="md-ul"/g, '') + '</ol>');
  html = html.replace(/((?:<li class="md-ul">[\s\S]*?<\/li>\n?)+)/g, (m) =>
    '<ul>' + m.replace(/ class="md-ol"| class="md-ul"/g, '') + '</ul>');
  html = html.split('\n').map((line) => {
    const t = line.trim();
    if (!t || t.startsWith('<')) return line;
    return `<p>${t}</p>`;
  }).join('\n');
  return html;
}

const cache: Record<string, string> = {};
async function fetchMd(key: string): Promise<string> {
  if (cache[key]) return cache[key];
  const res = await fetch(`/note/${key}.md`);
  if (!res.ok) throw new Error(`Failed to fetch markdown: ${res.status}`);
  const text = await res.text();
  const html = md(text);
  cache[key] = html;
  return html;
}

type TabId = "tange" | "khalig";

export function KnowledgeSection() {
  const { locale, t } = useLocale();
  const [active, setActive] = useState<TabId>("tange");
  const [content, setContent] = useState("");
  const [loading, setLoading] = useState(false);
  const overlayRef = useRef<HTMLDivElement>(null);

  // ── Animate-open state: overlay + modal always in DOM, toggle --on classes ──
  const [mounted, setMounted] = useState(false);   // is DOM present?
  const [animOpen, setAnimOpen] = useState(false);  // --on class active?
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const openModal = useCallback(() => {
    if (closeTimer.current) { clearTimeout(closeTimer.current); closeTimer.current = null; }
    setMounted(true);
    // next frame → add --on so CSS transition plays
    requestAnimationFrame(() => requestAnimationFrame(() => setAnimOpen(true)));
  }, []);

  const closeModal = useCallback(() => {
    setAnimOpen(false);
    // wait for CSS transition to finish before removing from DOM
    closeTimer.current = setTimeout(() => setMounted(false), 300);
  }, []);

  useEffect(() => {
    // Clear cache when locale changes so next fetch uses correct language
    Object.keys(cache).forEach((k) => delete cache[k]);
    setContent("");
  }, [locale]);

  const mdKey = locale === "en" ? `${active}-en` : active;

  const TABS = [
    { id: "tange" as TabId, label: t("gateway.tab.tange") },
    { id: "khalig" as TabId, label: t("gateway.tab.khalig") },
  ];

  useEffect(() => {
    if (!animOpen) return;
    setLoading(true);
    fetchMd(mdKey).then((h) => { setContent(h); setLoading(false); });
  }, [mdKey, animOpen, locale]);

  useEffect(() => {
    if (!animOpen) return;
    const h = (e: KeyboardEvent) => { if (e.key === "Escape") closeModal(); };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [animOpen, closeModal]);

  // cleanup timer on unmount
  useEffect(() => () => { if (closeTimer.current) clearTimeout(closeTimer.current); }, []);

  return (
    <>
      {/* ═══ Gateway Card ═══ */}
      <button
        type="button"
        onClick={openModal}
        aria-label={t("gateway.ariaLabel")}
        className="gateway-card group relative w-full overflow-hidden outline-none focus-visible:ring-2 focus-visible:ring-accent cursor-pointer"
        dir={locale === "fa" ? "rtl" : "ltr"}
      >
        <div className="gateway-bg">
          <div className="gateway-ocean" />
          <div className="gateway-grid" />
          <div className="gateway-contour" />
          <div className="gateway-gate gateway-gate--left" />
          <div className="gateway-gate gateway-gate--right" />
          <div className="gateway-passage" />
          <div className="gateway-sonar" />
          <div className="gateway-sonar gateway-sonar--2" />
          <div className="gateway-particles" />
        </div>
        <div className="gateway-content">
          <div className="gateway-nav-icon float-anim">
            <Navigation className="h-4 w-4" />
          </div>
          <div className="gateway-text">
            <h2 className="gateway-title">{t("gateway.title")}</h2>
            <p className="gateway-subtitle">{t("gateway.subtitle")}</p>
          </div>
          <div className="gateway-meta" dir="ltr">
            {(() => { const parts = t("gateway.meta").split("•"); return (
              <>
                <span>{parts[0]?.trim()}</span>
                <span className="gateway-meta-dot">•</span>
                <span>{parts[1]?.trim()}</span>
              </>
            ); })()}
          </div>
          <div className="gateway-cta">
            <span>{t("gateway.cta")}</span>
            <ChevronLeft className="h-3.5 w-3.5" />
          </div>
        </div>
      </button>

      {/* ═══ Modal (portal to body — escapes main's z-index stacking context) ═══ */}
      {mounted && createPortal(
        <div
          ref={overlayRef}
          className={cn("knowledge-overlay", animOpen && "knowledge-overlay--on")}
          role="dialog"
          aria-modal="true"
          aria-label={t("gateway.modalTitle")}
          dir={locale === "fa" ? "rtl" : "ltr"}
          onClick={(e) => { if (e.target === overlayRef.current) closeModal(); }}
        >
          <div className={cn("knowledge-modal", animOpen && "knowledge-modal--on")}>
            <button onClick={closeModal} className="knowledge-close-btn" aria-label={t("modal.ariaClose")}>
              <X className="h-4 w-4" />
            </button>
            <div className="knowledge-hero">
              <img src="/note-image.jpg" alt={t("gateway.heroAlt")} className="knowledge-hero-img" loading="eager" />
              <div className="knowledge-hero-gradient" />
            </div>
            {/* Tabs — use knowledge-tab CSS */}
            <div className="knowledge-tabs">
              {TABS.map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActive(tab.id)}
                  className={cn("knowledge-tab", active === tab.id && "knowledge-tab--active")}
                  aria-pressed={active === tab.id}
                >
                  {tab.label}
                </button>
              ))}
            </div>
            <div className="knowledge-divider" />
            <div className="knowledge-content">
              {loading ? (
                <div className="knowledge-loading"><div className="knowledge-loading-bar" /></div>
              ) : (
                <div className="knowledge-md" dangerouslySetInnerHTML={{ __html: content }} />
              )}
            </div>
          </div>
        </div>,
        document.body,
      )}
    </>
  );
}