<div align="center">

# HORMUZ COMMAND — مستندات فنی
### Strait of Hormuz Real-Time Dashboard

</div>

---

## راهنمای مستندات — Documentation Guide

<div dir="rtl">

این پوشه شامل مستندات فنی کامل پروژه هرمز است. هر فایل بخش خاصی از سامانه را پوشش می‌دهد.

</div>

<div dir="ltr">

This directory contains the complete technical documentation for the Hormuz project. Each file covers a specific aspect of the system.

</div>

---

## فهرست مستندات — Index

| فایل | عنوان | توضیح کوتاه |
|------|-------|-------------|
| [architecture.md](architecture.md) | معماری سیستم | نمای کلی معماری، جریان داده، فایل‌های کلیدی و تصمیمات طراحی |
| [features.md](features.md) | راهنمای ویژگی‌ها | جزئیات کامل تمام بخش‌های داشبورد |
| [api.md](api.md) | مرجع API و WebSocket | مستندات REST API و پروتکل WebSocket |
| [risk-engine.md](risk-engine.md) | موتور ریسک | عوامل پنج‌گانه، فرمول‌ها و سطوح ریسک |
| [deployment.md](deployment.md) | راهنمای استقرار | نصب، پیکربندی و اجرای سرور |
| [data-sources.md](data-sources.md) | منابع داده | منابع داده زنده، فیدهای RSS و دسته‌بندی اخبار |

---

## فناوری‌ها — Tech Stack

| فناوری | نسخه | کاربرد |
|--------|------|--------|
| Next.js | 16 | فریم‌ورک (App Router + Custom Server) |
| React | 19 | کامپوننت‌های UI |
| TypeScript | 5 | ایمنی نوع |
| Tailwind CSS | 4 | استایل‌دهی |
| MapLibre GL | 6 | نقشه تعاملی |
| Recharts | 3 | نمودارها |
| Liveline | — | نمودار لحظه‌ای ریسک |
| Zod | 3 | اعتبارسنجی داده |
| Node.js | 22+ | رانتایم سرور |
| WebSocket | بومی | ارسال لحظه‌ای داده |
| Node.js | 22+ | رانتایم سرور |
| WebSocket | بومی | ارسال لحظه‌ای داده |

---

## ساختار پروژه — Project Structure

```
hd/
├── app/
│   ├── page.tsx              # صفحه اصلی داشبورد
│   ├── globals.css           # استایل‌های سراسری
│   └── layout.tsx            # لایوت اصلی (rtl, Vazirmatn)
├── components/
│   ├── knowledge/            # دروازه خلیج فارس (بلاگ)
│   │   └── KnowledgeSection.tsx
│   ├── kpi/                  # شاخص‌های بازار
│   │   └── KpiGrid.tsx
│   ├── market/               # تحلیل بازار
│   │   └── MarketInsightDrawer.tsx
│   ├── map/                  # نقشه تعاملی
│   │   └── HormuzMap.tsx
│   ├── media/                # گالری تصاویر
│   │   └── MediaGallery.tsx
│   ├── news/                 # فید اخبار
│   │   └── NewsFeed.tsx
│   ├── risk/                 # شاخص ریسک و سناریو
│   │   ├── RiskCard.tsx
│   │   └── ScenarioCard.tsx
│   └── providers/            # ارائه‌دهنده‌ها
│       └── DashboardLiveProvider.tsx
├── lib/
│   ├── __tests__/            # تست‌های واحد
│   │   ├── integration-flow.test.ts
│   │   ├── risk-engine.test.ts
│   │   ├── data-validation.test.ts
│   │   ├── content-manager.test.ts
│   │   └── news-classifier.test.ts
│   ├── live-store.ts         # فروشگاه حافظه‌ای
│   ├── live-providers.ts     # دریافت‌کننده‌های داده
│   ├── risk-engine.ts        # موتور ریسک
│   ├── types.ts              # تایپ‌های مشترک
│   └── i18n.tsx              # سیستم بومی‌سازی
├── note/                     # محتوای Markdown
│   ├── fa/                   # محتوای فارسی
│   │   ├── hormuz.md
│   │   └── persian-gulf.md
│   └── en/                   # محتوای انگلیسی
│       ├── hormuz.md
│       └── persian-gulf.md
├── server.mts                # سرور سفارشی
├── package.json              # وابستگی‌ها
└── docs/                     # مستندات فنی
    ├── README.md             # این فایل
    ├── architecture.md       # معماری سیستم
    ├── features.md           # راهنمای ویژگی‌ها
    ├── api.md                # مرجع API
    ├── risk-engine.md        # موتور ریسک
    ├── deployment.md         # راهنمای استقرار
    └── data-sources.md       # منابع داده
```

---

## تصمیمات کلیدی طراحی — Design Decisions

<div dir="rtl">

| تصمیم | دلیل |
|-------|------|
| **WebSocket سفارشی** | حذف وابستگی Socket.IO، کنترل کامل روی فریمینگ و ping/pong |
| **فروشگاه `globalThis`** | مقاوم در برابر hot reload در محیط توسعه Next.js |
| **RTL-first** | تمام UI فارسی است؛ اعداد لاتین برای خوانایی بهتر |
| **کلید API سمت سرور** | AISStream و سایر کلیدها هرگز به مرورگر ارسال نمی‌شوند |
| **تست‌های خالص** | ۵ فایل تست بدون فریم‌ورک، فقط `node:test` |

</div>

<div dir="ltr">

| Decision | Rationale |
|----------|-----------|
| **Custom WebSocket** | Drop Socket.IO dependency, full control over framing and ping/pong |
| **`globalThis` store** | Survives Next.js hot reload in dev mode |
| **RTL-first** | All UI in Farsi; Latin numerals for readability |
| **Server-side API keys** | AISStream and other keys never reach the browser |
| **Pure unit tests** | 5 test files, no framework, just `node:test` |

</div>

---

## فایل‌های مرتبط — Related Files

<div dir="rtl">

- **README.md** — خلاصه پروژه و راهنمای سریع شروع
- **server.mts** — نقطه ورود سرور
- **lib/i18n.tsx** — تمام رشته‌های ترجمه UI
- **public/** — فایل‌های استاتیک (نقشه‌ها، تصاویر)

</div>

<div dir="ltr">

- **README.md** — Project overview and quick start guide
- **server.mts** — Server entry point
- **lib/i18n.tsx** — All UI translation strings
- **public/** — Static assets (maps, images)

</div>
