<div align="center">

# HORMUZ COMMAND

### داشبورد پایش تنگه هرمز
### Strait of Hormuz Real-Time Dashboard

مرکز فرماندهی لحظه‌ای بازار انرژی، کشتیرانی و ریسک ژئوپلیتیک تنگه هرمز

![Next.js](https://img.shields.io/badge/Next.js-16-black?logo=next.js)
![React](https://img.shields.io/badge/React-19-61dafb?logo=react)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178c6?logo=typescript)
![Tailwind CSS](https://img.shields.io/badge/Tailwind-4-06b6d4?logo=tailwindcss)
![MapLibre](https://img.shields.io/badge/MapLibre-6-333?logo=maplibre)
![Node.js](https://img.shields.io/badge/Node.js-22+-339933?logo=node.js)
![License](https://img.shields.io/badge/license-MIT-green)

</div>

---

<div dir="rtl">

## نمای کلی

**Hormuz Dashboard** یک داشبورد عملیاتی بلادرنگ است که وضعیت تنگه هرمز — حیاتی‌ترین گلوگاه نفتی جهان — را در یک نگاه نمایش می‌دهد. این سامانه داده‌های خام از بازارهای مالی، AIS کشتیرانی، RSS اخبار فارسی و انگلیسی، و موتور ریسک را ترکیب کرده و از طریق WebSocket به صورت لحظه‌ای به مرورگر ارسال می‌کند.

</div>

<div dir="ltr">

**Hormuz Dashboard** is a real-time operational dashboard that displays the status of the Strait of Hormuz — the world's most critical oil chokepoint — at a glance. It combines raw data from financial markets, AIS shipping, Persian/English RSS news, and a composite risk engine, delivering everything to the browser live via WebSocket.

</div>

---

## ویژگی‌ها — Features

<div dir="rtl">

| بخش | توضیح |
|-----|-------|
| **نقشه تعاملی دریایی** | نمایش لحظه‌ای شناورها روی نقشه MapLibre با کلاستر خودکار، فیلتر نوع کشتی و مارکرهای رویداد |
| **شاخص‌های بازار** | نفت برنت، طلا، طلای ۱۸ عیار، دلار آمریکا، USDT/تومان، شاخص DXY، ترافیک کشتی‌ها |
| **تحلیل بازار** | پنل جزئیات هر شاخص با نمودار زنده، تغییرات ریسک و هشدار قیمت |
| **ترافیک AIS** | دریافت داده شناورها از AISStream با بازخودکار اتصال و حذف خودکار شناورهای قدیمی |
| **اخبار زنده** | فید ترکیبی فارسی (ایرنا، مهر، ایسنا) و انگلیسی (Google News, GDELT) با دسته‌بندی خودکار |
| **موتور ریسک** | شاخص ترکیبی ۰–۱۰۰ از ۵ عامل وزن‌دار با نمودار تاریخچه |
| **سناریوسازی** | شبیه‌سازی what-if شوک نفت و کشتیرانی به‌صورت کاملاً سمت کلاینت |
| **دروازه خلیج فارس** | بخش دانش تعاملی درباره اهمیت استراتژیک تنگه هرمز و خلیج فارس |
| **بومی‌سازی دوزبانه** | رابط کاربری فارسی/انگلیسی با RTL کامل و فونت Vazirmatn |
| **تم تاریک/روشن** | انتخاب خودکار بر اساس تنظیمات سیستم‌عامل |
| **خروجی تصویر** | دانلود نقشه یا کل داشبورد به‌صورت PNG |

</div>

<div dir="ltr">

| Feature | Description |
|---------|-------------|
| **Interactive Maritime Map** | Real-time vessel positions on MapLibre with auto-clustering, vessel-type filters and event markers |
| **Market KPIs** | Brent crude, gold, 18K gold, USD/IRR, USDT/IRT, DXY index, vessel traffic |
| **Market Insight Drawer** | Detailed chart, risk impact, and price alert for each indicator |
| **AIS Shipping Traffic** | Live vessel data from AISStream with auto-reconnect and stale vessel eviction |
| **Live News** | Combined Persian (IRNA, ISNA, Mehr) and English (Google News, GDELT) feeds with auto-categorization |
| **Risk Engine** | Composite score 0–100 from 5 weighted factors with history chart |
| **Scenario Lab** | What-if simulation of oil shock and shipping disruption (entirely client-side) |
| **Gateway to the Persian Gulf** | Interactive knowledge section about the strategic importance of the Strait of Hormuz |
| **Bilingual i18n** | Full Farsi/English UI with RTL support and Vazirmatn font |
| **Dark/Light Theme** | Automatic system preference detection with custom color palette |
| **Image Export** | Download map or full dashboard as PNG |

</div>

---

## پیش‌نمایش — Preview

<div align="center">

```
┌─────────────────────────────────────────────────────────────────────────┐
│  ◉ HORMUZ COMMAND · LIVE      🟢 بازار  🟢 AIS  🟢 اخبار  🟢 ریسک     │
├────────────┬────────────┬────────────┬────────────┬────────────────────┤
│  نفت برنت  │  طلای جهان │  USD/IRR   │ DXY Index  │   ترافیک کشتی    │
│   $72.45   │   $2,341   │  58,200    │  103.42    │       142         │
│   +2.3% ↑  │  -0.5% ↓   │ +1.2% ↑   │  -0.3% ↓   │     +12 ↑        │
├────────────┴────────────┴────────────┴────────────┴────────────────────┤
│  ┌───────────────────── نقشه تعاملی تنگه هرمز ───────────────────┐   │
│  │  ⚓ ─── ⚓ ─── ⚓ ─── ⚓ ─── ⚓                                  │   │
│  │        ⚓ ─── ⚓ ─── ⚓                                          │   │
│  │  ⚓ ─── ⚓ ─── ⚓ ─── ⚓ ─── ⚓ ─── ⚓                            │   │
│  └────────────────────────────────────────────────────────────────┘   │
│  ┌────── ریسک ترکیبی ──────┐  ┌──── سیگنال‌های ریسک ────┐          │
│  │   ████████░░░░  57       │  │ • اخبار امنیتی    8      │          │
│  │   ELEVATED               │  │ • تراکم کشتی     12      │          │
│  └──────────────────────────┘  │ • نفت برنت       15      │          │
│                                 └──────────────────────────┘          │
├───────────────────────────────────────────────────────────────────────┤
│  ┌──── اخبار و رویدادها ─────────────────────────────────────────┐   │
│  │ 🔴 ایرنا · حمله به نفتکش در تنگه هرمز · ۲ دقیقه پیش         │   │
│  │ 🟠 Reuters · Oil prices surge amid Hormuz tensions             │   │
│  │ 🟡 مهر · برگزاری نشست اوپک در وین · ۱۵ دقیقه پیش             │   │
│  └────────────────────────────────────────────────────────────────┘   │
└───────────────────────────────────────────────────────────────────────┘
```

</div>

---

## فناوری‌ها — Tech Stack

| فناوری | نسخه | کاربرد |
|--------|------|--------|
| **Next.js** | 16 | فریم‌ورک (App Router + Custom Server) |
| **React** | 19 | کامپوننت‌های UI |
| **TypeScript** | 5 | ایمنی نوع |
| **Tailwind CSS** | 4 | استایل‌دهی |
| **MapLibre GL** | 6 | نقشه تعاملی |
| **Recharts** | 3 | نمودارها |
| **Liveline** | — | نمودار لحظه‌ای ریسک |
| **Zod** | 3 | اعتبارسنجی داده |
| **Node.js** | 22+ | رانتایم سرور |
| **WebSocket** | بومی | ارسال لحظه‌ای داده |

---

## جریان داده — Data Flow

1. **سرور** هر ۳۰ ثانیه بازار، هر ۶۰ ثانیه اخبار را refresh می‌کند
2. **AIS** از AISStream به‌صورت streaming وارد می‌شود
3. **ریسک** هر بار با تغییر داده‌ها محاسبه مجدد می‌شود
4. **WebSocket** تغییرات را فوراً به تمام کلاینت‌های متصل broadcast می‌کند
5. **کلاینت** React state را آپدیت کرده و UI بدون refresh رندر می‌شود

---

## شروع سریع — Quick Start

### پیش‌نیازها

- **Node.js** >= 22
- **npm** >= 9
- کلید **AISStream** (اختیاری — برای داده شناورها)

### نصب و اجرا

```bash
# کلون کنید
git clone <repo-url>
cd hd

# وابستگی‌ها را نصب کنید
npm install

# متغیرهای محیطی را تنظیم کنید
cp .env.example .env.local

# اجرا در حالت توسعه
npm run dev

# یا اجرا در حالت تولید
npm run build && npm start
```

داشبورد روی `http://localhost:3000` در دسترس است.

---

## دسترسی مستقیم به API — API Endpoints

```
GET  /api/health       → وضعیت سرویس‌ها
GET  /api/prices       → شاخص‌های بازار + سری زمانی
GET  /api/vessels      → موقعیت شناورها + رویدادها
GET  /api/news         → اخبار زنده
WS   /ws/dashboard     → WebSocket: snapshot + آپدیت لحظه‌ای
```

> جزئیات کامل در [docs/api.md](docs/api.md).

---

## متغیرهای محیطی — Environment Variables

| متغیر | پیش‌فرض | توضیح |
|--------|---------|-------|
| `DATA_MODE` | `live` | `live` (داده واقعی — بدون mock در مسیر live) |
| `PORT` | `3000` | پورت سرور |
| `BIND_HOST` | `0.0.0.0` | آدرس bind سرور |
| `MARKET_REFRESH_MS` | `30000` | فاصله refresh بازار (ms) |
| `NEWS_REFRESH_MS` | `60000` | فاصله refresh اخبار (ms) |
| `NEWS_MAX_AGE_MS` | `259200000` | حداکثر عمر اخبار (3 روز) |
| `AISSTREAM_API_KEY` | — | کلید API سرویس AISStream (فقط سمت سرور) |
| `USD_IRR_API_URL` | — | API نرخ دلار |
| `NEWS_RSS_FEEDS` | — | فیدهای RSS سفارشی |
| `UPSTASH_REDIS_REST_URL` | — | آدرس Upstash Redis (اختیاری) |
| `UPSTASH_REDIS_REST_TOKEN` | — | توکن Upstash Redis |

---

## ساختار پروژه — Project Structure

```
hd/
├── server.mts                        سرور سفارشی: HTTP + WebSocket
├── app/
│   ├── layout.tsx                    روت layout — فونت Vazirmatn + IBM Plex Mono
│   ├── page.tsx                      صفحه اصلی داشبورد
│   └── globals.css                   تم روشن/تاریک + کامپوننت‌های پایه CSS
├── components/
│   ├── chart/VolatilityChart         نمودار تحلیلی بازار (Recharts)
│   ├── export/ExportButtons          خروجی PNG نقشه و داشبورد
│   ├── knowledge/KnowledgeSection    دروازه خلیج فارس (بخش دانش تعاملی)
│   ├── kpi/KpiCard, KpiGrid          کارت و گرید شاخص‌های بازار
│   ├── layout/StatusTicker           نوار وضعیت سرویس‌ها (زنده)
│   ├── map/HormuzMap                 نقشه MapLibre — شناورها + کلاستر + رویدادها
│   ├── market/MarketInsightDrawer    دریور تحلیل بازار (نمودار + هشدار قیمت)
│   ├── media/MediaGallery            گالری رسانه و منابع زنده
│   ├── news/NewsFeed, CriticalNews   فید اخبار + مodal اخبار بحرانی
│   ├── providers/                    اتصال WebSocket + مدیریت state لحظه‌ای
│   ├── risk/RiskCard, ScenarioCard   کارت ریسک + سناریوسازی
│   └── theme/ThemeToggle             تاگل تم روشن/تاریک
├── hooks/
│   ├── useNews.ts                    هوک اخبار
│   ├── usePrices.ts                  هوک قیمت‌ها
│   └── useVessels.ts                 هوک شناورها
├── lib/
│   ├── live-providers.ts             دریافت داده: Yahoo, AIS, RSS, GDELT
│   ├── live-store.ts                 فروشگاه in-memory + broadcast WebSocket
│   ├── risk-engine.ts                موتور محاسبه ریسک ترکیبی
│   ├── types.ts                      تایپ‌های TypeScript مشترک
│   ├── utils.ts                      ابزارهای helper
│   └── i18n.tsx                      سیستم بومی‌سازی فارسی/انگلیسی
├── lib/__tests__/                    تست‌های واحد
├── public/                           فایل‌های استاتیک
├── docs/                             مستندات فنی
└── note/                             محتوای بخش دروازه خلیج فارس
```

---

## WebSocket Protocol

### پیام‌های سرور → کلاینت

```json
{ "type": "snapshot",      "data": DashboardSnapshot }
{ "type": "price.update",  "data": { kpis, priceSeries } }
{ "type": "vessels.update", "data": VesselCollection }
{ "type": "news.new",      "data": NewsItem[] }
{ "type": "risk.update",   "data": { risk, history } }
{ "type": "status.update", "data": SystemStatus }
{ "type": "event.new",     "data": RegionEvent[] }
```

### ویژگی‌های فنی

- **کلاستر خودکار** شناورها در سطوح زوم پایین
- **reattach** خودکار با backoff نمایی (1s → 2s → 4s → ... → 30s max)
- **protect** سراسری در برابر ارسال به سوکت‌های بسته با `readyState` getter زنده
- **protect** سراسری با try/catch در تمام مسیرهای ارسال WebSocket
- **REST API** ساده برای دسترسی مستقیم به snapshot (بدون WebSocket)

---

## بومی‌سازی و امنیت — Localization & Security

### بومی‌سازی

- تمام برچسب‌های UI به **فارسی** هستند (`dir="rtl"`)
- اعداد لاتین (`dir="ltr"`) برای خوانایی بهتر مقادیر عددی
- زمان با `date-fns/locale/fa-IR` نمایش داده می‌شود
- اخبار فارسی از RSS ایرنا، مهر، ایسنا در اولویت هستند
- فونت اصلی: **Vazirmatn** (بهترین فونت فارسی برای UI)
- تم تاریک: رنگ‌های سفارشی برای خوانایی در پس‌زمینه تاریک

### امنیت

- API keyها **server-side** هستند — هیچ‌وقت به client ارسال نمی‌شوند
- External fetchها **timeout** دارند (12 ثانیه)
- WebSocket reconnect **محدود و exponential** است (حداکثر 30 ثانیه)
- داده‌های external قبل از ورود به UI **normalize** می‌شوند
- در Production باید **authentication/rate-limit** اضافه شود

---

## داده‌های لحظه‌ای — Live Data (بدون Mock)

**هیچ داده‌ی شبیه‌سازی‌شده‌ای (mock) در مسیر live وجود ندارد.**

| داده | رفتار در حالت live |
|------|-------------------|
| **شناورها** | مستقیم از AISStream دریافت می‌شوند. اگر AISStream در دسترس نباشد، نقشه خالی نمایش می‌دهد — هیچ شناورهای ساختگی نشان داده نمی‌شود. |
| **رویدادها** | از اخبار خبری استخراج می‌شوند. خبرهای `critical` یا `high` به مارکرهای نقشه تبدیل می‌شوند. |
| **اخبار** | از فیدهای RSS (Google News + GDELT) + منابع فارسی (ایرنا، مهر، ایسنا) |
| **بازار** | از Yahoo Finance + ExchangeRate-API |

> کلید AIS فقط روی سرور نگه‌داری می‌شود. مرورگر هرگز مستقیماً به AISStream متصل نمی‌شود.

---

## تست و بررسی نهایی — Verification

```bash
npx tsc --noEmit                  # بررسی type
npm run lint                      # بررسی کیفیت کد
npm test                          # اجرای تست‌ها
npm run build                     # بیلد
npm start                         # اجرا

curl http://127.0.0.1:3000/api/health   # health check
```

---

## مستندات — Documentation

جزئیات کامل در پوشه [`docs/`](docs/):

| فایل | محتوا |
|------|-------|
| [docs/architecture.md](docs/architecture.md) | معماری سیستم |
| [docs/features.md](docs/features.md) | راهنمای ویژگی‌ها |
| [docs/api.md](docs/api.md) | مرجع API و WebSocket |
| [docs/risk-engine.md](docs/risk-engine.md) | موتور ریسک |
| [docs/deployment.md](docs/deployment.md) | راهنمای استقرار |
| [docs/data-sources.md](docs/data-sources.md) | منابع داده |

---

## دستورات — Commands

```bash
npm run dev          # اجرای توسعه (hot reload)
npm run build        # بیلد تولید
npm start            # اجرای تولید
npm run lint         # بررسی کیفیت کد (ESLint)
npm test             # اجرای تست‌ها
```

---

## لایسنس — License

MIT License
