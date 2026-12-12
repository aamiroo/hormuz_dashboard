"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

export type Locale = "fa" | "en";
export type Dir = "rtl" | "ltr";

const T = {
  /* ── Header ── */
  "header.subtitle": { fa: "مرکز پایش بازار، کشتیرانی و ریسک ژئوپلیتیک تنگه هرمز", en: "Strait of Hormuz — Market, Shipping & Geopolitical Risk" },
  "header.critical": { fa: "اخبار بحرانی", en: "Critical alerts" },

  /* ── Navigation rail ── */
  "sidebar.nav": { fa: "ناوبری داشبورد", en: "Dashboard navigation" },
  "sidebar.system": { fa: "وضعیت سامانه", en: "System Status" },
  "sidebar.fleet": { fa: "ترکیب ناوگان", en: "Fleet Composition" },
  "sidebar.close": { fa: "بستن منو", en: "Close menu" },
  "nav.overview": { fa: "نمای کلی بازار", en: "Market Overview" },
  "nav.map": { fa: "نقشه زنده", en: "Live Map" },
  "nav.risk": { fa: "شاخص ریسک", en: "Risk Index" },
  "nav.market": { fa: "نمودار بازار", en: "Market Chart" },
  "nav.intel": { fa: "فید اخبار", en: "News Feed" },
  "nav.knowledge": { fa: "دروازه خلیج فارس", en: "Gulf Gateway" },

  /* ── Stat tiles ── */
  "stat.criticalNews": { fa: "اخبار بحرانی", en: "Critical News" },
  "stat.clickToView": { fa: "کلیک برای مشاهده", en: "Click to view" },
  "stat.currentRisk": { fa: "ریسک فعلی", en: "Current Risk" },
  "stat.iranMarket": { fa: "بازار ایرانی", en: "Iran Market" },
  "stat.kpiHint": { fa: "روی هر KPI کلیک کنید؛ نمودار، اثر ریسک و هشدار قیمت باز می‌شود.", en: "Click any KPI to open chart, risk impact & price alert." },

  /* ── Map ── */
  "map.liveView": { fa: "تصویر زنده دریایی", en: "Live Maritime View" },
  "map.hormuz": { fa: "نقشه تنگه هرمز", en: "Strait of Hormuz Map" },
  "map.vessels": { fa: "شناور", en: "Vessels" },
  "map.zoomHint": { fa: "زوم + کلیک روی شناورها", en: "Zoom + Click vessels" },
  "map.all": { fa: "همه", en: "All" },
  "map.tanker": { fa: "نفتکش", en: "Tanker" },
  "map.cargo": { fa: "باربری", en: "Cargo" },
  "map.passenger": { fa: "مسافربری", en: "Passenger" },
  "map.fishing": { fa: "ماهیگیری", en: "Fishing" },
  "map.military": { fa: "نظامی", en: "Military" },
  "map.stale": { fa: "قدیمی", en: "STALE" },
  "map.live": { fa: "زنده", en: "LIVE" },
  "map.destination": { fa: "مقصد:", en: "Destination:" },

  /* ── Chart ── */
  "chart.pulse": { fa: "نبض بازار", en: "Market Pulse" },
  "chart.title": { fa: "نمودار تحلیلی بازار", en: "Market Analysis" },
  "chart.hint": { fa: "برای جزئیات روی KPI کلیک کنید", en: "Click KPI for details" },
  "chart.live": { fa: "زنده", en: "Live" },
  "chart.noData": { fa: "داده‌ای برای نمایش این بازه/دارایی در دسترس نیست.", en: "No data available for this range/asset." },
  "chart.loading": { fa: "در حال دریافت داده‌های نمودار...", en: "Loading chart data..." },
  "chart.error": { fa: "دریافت داده‌های نمودار با خطا مواجه شد.", en: "Failed to load chart data." },

  /* ── Risk ── */
  "risk.signals": { fa: "سیگنال‌های ریسک", en: "Risk Signals" },
  "risk.scenario": { fa: "سناریوهای ریسک", en: "Risk Scenarios" },
  "risk.change": { fa: "تغییر", en: "Change" },
  "risk.impact": { fa: "اثر روی ریسک", en: "Risk Impact" },

  /* ── News ── */
  "news.title": { fa: "مرکز اخبار و رویداد", en: "News & Events" },
  "news.all": { fa: "همه", en: "All" },
  "news.persian": { fa: "فارسی", en: "FA" },
  "news.english": { fa: "English", en: "EN" },
  "news.critical": { fa: "بحرانی", en: "Critical" },
  "news.empty": { fa: "برای این فیلتر خبری دریافت نشده است.", en: "No news received for this filter." },
  "news.loading": { fa: "در حال دریافت اخبار...", en: "Loading news..." },
  "news.error": { fa: "دریافت اخبار با خطا مواجه شد.", en: "Failed to load news." },
  "news.stale": { fa: "فید stale است؛ آخرین داده معتبر نمایش داده می‌شود.", en: "Feed is stale; showing last valid data." },
  "news.modalTitle": { fa: "اخبار بحرانی", en: "Critical News" },

  /* ── Status ticker ── */
  "status.market": { fa: "بازار", en: "Market" },
  "status.ais": { fa: "AIS", en: "AIS" },
  "status.news": { fa: "اخبار", en: "News" },
  "status.risk": { fa: "ریسک", en: "Risk" },

  /* ── Export ── */
  "export.map": { fa: "خروجی نقشه", en: "Export Map" },
  "export.dash": { fa: "خروجی کامل داشبورد", en: "Export Dashboard" },
  "export.busy": { fa: "در حال ساخت تصویر...", en: "Generating…" },

  /* ── Theme ── */
  "theme.light": { fa: "حالت روشن", en: "Light Mode" },
  "theme.dark": { fa: "حالت تاریک", en: "Dark Mode" },

    /* ── Gateway ── */
  "gateway.title": { fa: "دروازه خلیج فارس", en: "Gateway to the Persian Gulf" },
  "gateway.subtitle": { fa: "در مورد اهمیت و تاریخچه این منطقه راهبردی بیشتر بدانید", en: "Learn about the strategic importance and history of this vital region" },
  "gateway.cta": { fa: "مشاهده", en: "Explore" },
  "gateway.meta": { fa: "خلیج فارس • تنگه هرمز", en: "PERSIAN GULF • HORMUZ" },
  "gateway.tab.tange": { fa: "تنگه هرمز", en: "Strait of Hormuz" },
  "gateway.tab.khalig": { fa: "خلیج فارس", en: "Persian Gulf" },
  "gateway.heroAlt": { fa: "نقشه تنگه هرمز و خلیج فارس", en: "Map of Strait of Hormuz and Persian Gulf" },
  "gateway.modalTitle": { fa: "دروازه خلیج فارس", en: "Gateway to the Persian Gulf" },
  "gateway.ariaLabel": { fa: "دروازه خلیج فارس", en: "Gateway to the Persian Gulf" },

  /* ── Footer ── */
  "footer.data": { fa: "داده‌ها server-side جمع‌آوری و از طریق WebSocket به داشبورد push می‌شوند.", en: "Data collected server-side and pushed to the dashboard via WebSocket." },

  /* ── Misc ── */
  "modal.close": { fa: "بستن", en: "Close" },
  "modal.ariaClose": { fa: "بستن", en: "Close" },
  "market.insight": { fa: "هوش بازار", en: "Market Insight" },
  "news.subtitle": { fa: "فید فارسی و انگلیسی — زنده از RSS و GDELT", en: "Persian & English feed — Live from RSS & GDELT" },

  /* ── Critical News Modal ── */
  "critical.count": { fa: "{{n}} مورد در فید زنده", en: "{{n}} items in live feed" },
  "critical.empty": { fa: "در حال حاضر خبر بحرانی ثبت نشده است.", en: "No critical news recorded at this time." },

  /* ── Scenario ── */
  "scenario.title": { fa: "آزمایشگاه سناریو", en: "Scenario Lab" },
  "scenario.heading": { fa: "اگر شرایط بدتر شود؟", en: "What if conditions worsen?" },
  "scenario.disclaimer": { fa: "شبیه‌سازی سناریویی — پیش‌بینی نیست.", en: "Scenario simulation — not a forecast." },
  "scenario.oilShock": { fa: "شوک نفت", en: "Oil Shock" },
  "scenario.shippingShock": { fa: "شوک کشتیرانی", en: "Shipping Shock" },
  "scenario.base": { fa: "پایه", en: "Base" },
  "scenario.projected": { fa: "سناریو", en: "Projected" },

  /* ── Market Insight Drawer ── */
  "drawer.riskImpact": { fa: "اثر روی ریسک", en: "Risk Impact" },
  "drawer.liveChart": { fa: "روند زنده بازار", en: "Live Trend" },
  "drawer.priceAlert": { fa: "هشدار قیمت", en: "Price Alert" },
  "drawer.alertHint": { fa: "سطح هشدار در مرورگر ذخیره می‌شود.", en: "Alert is stored in browser." },
  "drawer.save": { fa: "ذخیره", en: "Save" },
  "drawer.placeholder": { fa: "مثلاً 100", en: "e.g. 100" },
  "drawer.riskAssess": { fa: "برداشت ریسک", en: "Risk Assessment" },
  "drawer.riskDetail": { fa: "ریسک فعلی هرمز {{score}} و در سطح {{level}} است. تغییرات این بازار فقط به‌عنوان سیگنال ورودی موتور ریسک استفاده می‌شود.", en: "Current Hormuz risk is {{score}} at {{level}} level. These market changes are used only as input signals for the risk engine." },

  /* ── Media Gallery ── */
  "media.title": { fa: "رسانه و منابع زنده", en: "Live Media & Sources" },
  "media.waiting": { fa: "در انتظار دریافت منابع زنده...", en: "Waiting for live sources..." },

  /* ── KPI Grid ── */
  "kpi.error": { fa: "دریافت داده‌های بازار با خطا مواجه شد.", en: "Failed to fetch market data." },
  "kpi.stale": { fa: "داده‌های بازار stale هستند؛ آخرین مقدار معتبر نمایش داده می‌شود.", en: "Market data is stale; showing last valid values." },

  /* ── Change label ── */
  "change": { fa: "تغییر", en: "Change" },

  /* ── Risk Card ── */
  "risk.title": { fa: "شاخص ریسک هرمز", en: "Hormuz Risk Index" },
  "risk.subtitle": { fa: "محاسبه‌شده از بازار، AIS و اخبار", en: "Calculated from market, AIS & news" },
  "risk.outOf100": { fa: "از ۱۰۰", en: "out of 100" },
  "risk.level.LOW": { fa: "کم", en: "Low" },
  "risk.level.MODERATE": { fa: "متوسط", en: "Moderate" },
  "risk.level.ELEVATED": { fa: "افزایش‌یافته", en: "Elevated" },
  "risk.level.HIGH": { fa: "بالا", en: "High" },
  "risk.level.CRITICAL": { fa: "بحرانی", en: "Critical" },
  "risk.desc.GREEN": { fa: "وضعیت پایدار؛ فشار ژئوپلیتیک و بازار در محدوده کنترل‌شده است.", en: "Stable condition; geopolitical and market pressure within controlled range." },
  "risk.desc.YELLOW": { fa: "سطح هوشیاری؛ نوسان بازار یا اخبار امنیتی نیازمند پایش مداوم است.", en: "Caution level; market volatility or security news requires continuous monitoring." },
  "risk.desc.RED": { fa: "سطح هشدار؛ ترکیب اخبار بحرانی، ترافیک دریایی و نوسان نفت بالاست.", en: "Alert level; combination of critical news, maritime traffic & oil volatility is high." },
  "risk.waitingData": { fa: "در انتظار داده ریسک...", en: "Waiting for risk data..." },
  "risk.factors": { fa: "عوامل مؤثر", en: "Contributing Factors" },
  "risk.noFactors": { fa: "هنوز عامل ریسکی ثبت نشده است.", en: "No risk factors recorded yet." },

  /* ── Map Vessel Panel ── */
  "map.speed": { fa: "سرعت", en: "Speed" },
  "map.course": { fa: "مسیر", en: "Course" },
  "map.vesselType": { fa: "نوع", en: "Type" },
  "map.heading": { fa: "جهت", en: "Heading" },
  "map.updatedAt": { fa: "بروزرسانی:", en: "Updated:" },
  "map.loading": { fa: "در حال بارگذاری موقعیت شناورها...", en: "Loading vessel positions..." },

  /* ── Map Overlay Layers ── */
  "map.layers": { fa: "لایه‌ها", en: "Layers" },
  "map.overlayLayers": { fa: "لایه‌های نقشه", en: "Map Layers" },
  "map.layer.heatmap": { fa: "نقشه حرارتی", en: "Traffic Heatmap" },
  "map.layer.routes": { fa: "مسیرهای کشتیرانی", en: "Shipping Routes" },
  "map.layer.ports": { fa: "بنادر", en: "Ports" },
  "map.layer.terminals": { fa: "ترمینال‌ها", en: "Terminals" },
  "map.layer.riskZones": { fa: "مناطق ریسک", en: "Risk Zones" },

  /* ── News Filters ── */
  "news.filterAll": { fa: "همه", en: "All" },
  "news.filterFA": { fa: "فارسی", en: "Persian" },
  "news.filterEN": { fa: "English", en: "English" },
  "news.filterCritical": { fa: "بحرانی", en: "Critical" },

  /* ── KPI Labels ── */
  "kpi.brent": { fa: "نفت برنت", en: "Brent Oil" },
  "kpi.gold": { fa: "طلای جهانی", en: "Gold" },
  "kpi.gold_18k": { fa: "طلای ۱۸ عیار", en: "Gold 18K" },
  "kpi.btc": { fa: "بیت‌کوین", en: "Bitcoin" },
  "kpi.usdt_irt": { fa: "تتر/تومان (نوبیتکس)", en: "USDT/IRT" },
  "kpi.dxy": { fa: "شاخص دلار", en: "Dollar Index" },
  "kpi.hormuz_traffic": { fa: "ترافیک کشتی‌ها", en: "Vessel Traffic" },
} as const;

type TKey = keyof typeof T;

interface LocaleCtx {
  locale: Locale;
  dir: Dir;
  setLocale: (l: Locale) => void;
  t: (key: string, vars?: Record<string, string | number>) => string;
}

const Ctx = createContext<LocaleCtx>({
  locale: "fa",
  dir: "rtl",
  setLocale: () => {},
  t: (k) => k,
});

export function useLocale() {
  return useContext(Ctx);
}

export function LocaleProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>("fa");

  useEffect(() => {
    try {
      const saved = localStorage.getItem("hormuz-locale") as Locale | null;
      if (saved === "en" || saved === "fa") {
        setLocaleState(saved);
        document.documentElement.dir = saved === "fa" ? "rtl" : "ltr";
        document.documentElement.lang = saved;
      }
    } catch {}
  }, []);

  const setLocale = useCallback((l: Locale) => {
    setLocaleState(l);
    document.documentElement.dir = l === "fa" ? "rtl" : "ltr";
    document.documentElement.lang = l;
    try { localStorage.setItem("hormuz-locale", l); } catch {}
  }, []);

  const t = useCallback((key: string, vars?: Record<string, string | number>): string => {
    const entry = T[key as TKey];
    if (!entry) return key;
    let text: string = entry[locale] ?? entry.fa ?? key;
    if (vars) {
      for (const [k, v] of Object.entries(vars)) {
        text = text.replace(`{{${k}}}`, String(v));
      }
    }
    return text;
  }, [locale]);

  const value = useMemo<LocaleCtx>(
    () => ({ locale, dir: locale === "fa" ? "rtl" : "ltr", setLocale, t }),
    [locale, setLocale, t],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
