<div align="center">

# HORMUZ COMMAND

### داشبورد پایش تنگه هرمز

**مرکز فرماندهی لحظه‌ای بازار انرژی، کشتیرانی و ریسک ژئوپلیتیک تنگه هرمز**

![Next.js](https://img.shields.io/badge/Next.js-16-black?logo=next.js)
![React](https://img.shields.io/badge/React-19-61dafb?logo=react)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178c6?logo=typescript)
![Tailwind CSS](https://img.shields.io/badge/Tailwind-4-06b6d4?logo=tailwindcss)
![License](https://img.shields.io/badge/license-MIT-green)

</div>

---

## نمای کلی

**Hormuz Dashboard** یک داشبورد عملیاتی بلادرنگ (real-time) است که وضعیت تنگه هرمز — حیاتی‌ترین گلوگاه نفتی جهان — را در یک نگاه نمایش می‌دهد. این سامانه داده‌های خام از بازارهای مالی، AIS کشتیرانی، RSS اخبار فارسی و انگلیسی، و موتور ریسک را ترکیب کرده و از طریق WebSocket به صورت لحظه‌ای به مرورگر ارسال می‌کند.

### ویژگی‌های کلیدی

| بخش | توضیح |
|-----|-------|
| **نقشه تعاملی** | نمایش لحظه‌ای موقعیت شناورها روی نقشه MapLibre با کلاستر خودکار و فیلتر نوع کشتی |
| **شاخص‌های بازار** | قیمت نفت برنت، طلا، دلار آمریکا، شاخص DXY — با sparkline و تغییرات درصدی |
| **ترافیک AIS** | دریافت داده‌های AIS از AISStream با بازخودکار اتصال |
| **اخبار زنده** | فید ترکیبی فارسی (ایرنا، مهر، ایسنا) و انگلیسی از Google News و GDELT |
| **موتور ریسک** | محاسبه شاخص ریسک ترکیبی (0-100) از 5 عامل |
| **سناریوسازی** | شبیه‌سازی تأثیر شوک نفت و کشتیرانی بر شاخص ریسک |
| **تم تاریک/روشن** | پشتیبانی کامل از حالت تاریک با انتخاب خودکار |
| **خروجی تصویر** | دانلود تصویر نقشه یا کل داشبورد به‌صورت PNG |

---

## معماری

```
+----------------------------------------------------------+
|                     Browser (SPA)                         |
|  +----------+ +----------+ +----------+ +-----------+    |
|  | MapLibre | | KpiGrid  | |NewsFeed  | | RiskCard  |    |
|  | (vessels | | (market  | | (RSS +   | | (Liveline |    |
|  | + events)| |  KPIs)   | |  GDELT)  | |  chart)   |    |
|  +----+-----+ +----+-----+ +----+-----+ +-----+-----+   |
|       |             |            |              |         |
|       +------- DashboardLiveProvider ----------+          |
|                    ^  WebSocket  ^                        |
+--------------------+-------------+------------------------+
                     |             |
+--------------------v-------------v------------------------+
|                   Custom WS Server                         |
|  +--------------------------------------------------+     |
|  | server.mts -- HTTP + WebSocket on port 3000       |    |
|  | - Zero-dep WebSocket (handshake + frame encode)   |    |
|  | - Snapshot on connect + incremental broadcasts     |    |
|  | - REST: /api/health, prices, vessels, news         |    |
|  +----------+-----------------------+---------------+     |
|  +----------v----------+ +---------v-----------------+   |
|  | Live Providers       | | Risk Engine                |   |
|  | - Yahoo Finance      | | - 5 weighted factors       |   |
|  | - AISStream WS       | | - Score 0-100              |   |
|  | - RSS (IRNA, ISNA)   | | - 5 risk levels            |   |
|  | - GDELT API          | | - Live history track       |   |
|  | - ExchangeRate-API   | +---------------------------+   |
|  +----------------------+                                 |
|  +--------------------------------------------------+     |
|  | Live Store (in-memory) + optional Upstash Redis   |    |
|  +--------------------------------------------------+     |
+----------------------------------------------------------+
```

### جریان داده

1. **سرور** هر 30 ثانیه بازار، هر 60 ثانیه اخبار را refresh می‌کند
2. **AIS** از AISStream به‌صورت streaming وارد می‌شود
3. **ریسک** هر بار با تغییر داده‌ها محاسبه مجدد می‌شود
4. **WebSocket** تغییرات را فوراً به تمام کلاینت‌های متصل broadcast می‌کند
5. **کلاینت** React state را آپدیت کرده و UI بدون refresh رندر می‌شود

---

## شروع سریع

### پیش‌نیازها

- **Node.js** >= 18
- **npm** >= 9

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
npm run build
npm start
```

داشبورد روی `http://localhost:3000` در دسترس است.

---

## دسترسی مستقیم به API

```
GET /api/health       -> وضعیت سرویس‌ها
GET /api/prices       -> شاخص‌های بازار + سری زمانی
GET /api/vessels      -> موقعیت شناورها + رویدادها
GET /api/news         -> اخبار زنده
WS  /ws/dashboard     -> WebSocket: snapshot + آپدیت لحظه‌ای
```

---

## متغیرهای محیطی

| متغیر | پیش‌فرض | توضیح |
|--------|---------|-------|
| `DATA_MODE` | `live` | `live` (داده واقعی — بدون mock در مسیر live) |
| `PORT` | `3000` | پورت سرور |
| `BIND_HOST` | `0.0.0.0` | آدرس bind سرور |
| `MARKET_REFRESH_MS` | `30000` | فاصله refresh بازار (ms) |
| `NEWS_REFRESH_MS` | `60000` | فاصله refresh اخبار (ms) |
| `NEWS_MAX_AGE_MS` | `259200000` | حداکثر عمر اخبار (3 روز) |
| `AISSTREAM_API_KEY` | - | کلید API سرویس AISStream (فقط سمت سرور) |
| `USD_IRR_API_URL` | - | API نرخ دلار |
| `NEWS_RSS_FEEDS` | - | فیدهای RSS سفارشی |
| `UPSTASH_REDIS_REST_URL` | - | آدرس Upstash Redis (اختیاری) |
| `UPSTASH_REDIS_REST_TOKEN` | - | توکن Upstash Redis |

---

## ساختار پروژه

```
hd/
├── server.mts                     سرور سفارشی: HTTP + WebSocket
├── app/
│   ├── layout.tsx                 Root layout - فونت Vazirmatn + IBM Plex Mono
│   ├── page.tsx                   صفحه اصلی داشبورد
│   └── globals.css                تم روشن/تاریک + کامپوننت‌های پایه CSS
├── components/
│   ├── chart/VolatilityChart      نمودار سری زمانی قیمت (Recharts)
│   ├── export/ExportButtons       خروجی PNG نقشه و داشبورد
│   ├── kpi/KpiCard, KpiGrid       کارت و گرید شاخص‌های بازار
│   ├── layout/StatusTicker        نوار وضعیت سرویس‌ها
│   ├── map/HormuzMap              نقشه MapLibre - شناورها + کلاستر + رویدادها
│   ├── market/MarketInsightDrawer دریور هوش بازار (Liveline + هشدار قیمت)
│   ├── media/MediaGallery         گالری رسانه و منابع زنده
│   ├── news/NewsFeed              فید اخبار با فیلتر زبان و دسته‌بندی
│   ├── providers/                 اتصال WebSocket + مدیریت state لحظه‌ای
│   ├── risk/RiskCard              کارت شاخص ریسک (Liveline + عوامل)
│   └── theme/ThemeToggle          تاگل تم روشن/تاریک
├── hooks/
│   ├── useNews.ts                 هوک اخبار
│   ├── usePrices.ts               هوک قیمت‌ها
│   └── useVessels.ts              هوک شناورها
├── lib/
│   ├── live-providers.ts          توابع دریافت داده: Yahoo, AIS, RSS, GDELT
│   ├── live-store.ts              فروشگاه in-memory + broadcast WebSocket
│   ├── mock-data.ts               داده شبیه‌سازی‌شده (legacy — استفاده نمی‌شود)
│   ├── risk-engine.ts             موتور محاسبه ریسک ترکیبی
│   ├── fetchers.ts                لایه cache-aside (legacy — استفاده نمی‌شود)
│   ├── redis.ts                   کلاینت Upstash Redis (با fallback)
│   ├── types.ts                   تایپ‌های TypeScript سراسری
│   ├── utils.ts                   ابزارهای کمکی
│   └── export-utils.ts            تبدیل DOM به تصویر
├── .env.example                   الگوی متغیرهای محیطی
├── next.config.mjs                تنظیمات Next.js
└── tsconfig.json                  تنظیمات TypeScript
```

---

## فناوری‌ها

| لایه | فناوری | دلیل انتخاب |
|------|--------|-------------|
| **فرانت‌اند** | Next.js 16 + React 19 | SSR/SSG + App Router + RSC |
| **استایل** | Tailwind CSS 4 | utility-first + CSS variables |
| **فونت** | Vazirmatn + IBM Plex Mono | فونت فارسی + مونواسپیس برای اعداد |
| **نقشه** | MapLibre GL + react-map-gl | نقشه open-source با عملکرد بالا |
| **نمودار** | Recharts + Liveline | Recharts برای KPI / Liveline برای ریسک |
| **state لحظه‌ای** | WebSocket سفارشی | صفر وابستگی - handshake + frame encode دستی |
| **cache** | Upstash Redis یا in-memory | cache-aside با TTL + fallback |
| **اعتبارسنجی** | Zod | اعتبارسنجی runtime data |
| **صادرات تصویر** | modern-screenshot | تبدیل DOM به PNG |

---

## موتور ریسک

شاخص ریسک هرمز از 5 عامل وزن‌دار محاسبه می‌شود:

| عامل | سقف | منبع |
|------|-----|------|
| اخبار ژئوپلیتیک و امنیتی | 20 | دسته‌بندی Security/Geopolitics |
| شدت و تراکم کشتیرانی | 25 | تعداد شناورهای AIS فعال |
| حرکت نفت برنت | 20 | درصد تغییر قیمت برنت |
| سیگنال شاخص دلار | 10 | درصد تغییر DXY |
| اهمیت اخبار فوری | 25 | تعداد اخبار critical و high |

**سطوح ریسک:**

```
0-20    LOW
21-40   MODERATE
41-60   ELEVATED
61-80   HIGH
81-100  CRITICAL
```

> این شاخص صرفاً ابزار پایش است و توصیه سرمایه‌گاری محسوب نمی‌شود.

---

## WebSocket Protocol

سرویس از WebSocket سفارشی (بدون کتابخانه خارجی) استفاده می‌کند.

### پیام‌ها (Server -> Client)

```typescript
// پس از اتصال - کل state داشبورد
{ type: "snapshot",      data: DashboardSnapshot }

// آپدیت‌های جزئی
{ type: "price.update",   data: { kpis, priceSeries } }
{ type: "vessels.update", data: VesselCollection }
{ type: "news.new",       data: NewsItem[] }
{ type: "risk.update",    data: { risk, history } }
{ type: "status.update",  data: SystemStatus }
{ type: "event.new",      data: RegionEvent[] }
```

### ویژگی‌های فنی

- **کلاستر خودکار** شناورها در سطوح زوم پایین
- **reattach** خودکار با backoff نمایی (1s -> 2s -> 4s -> ... -> 30s max)
- **protect** سراسری در برابر ارسال به سوکت‌های بسته با `readyState` getter زنده
- **protect** سراسری با try/catch در تمام مسیرهای ارسال WebSocket
- **REST API** ساده برای دسترسی مستقیم به snapshot (بدون WebSocket)

---

## بومی‌سازی و راست‌چین

- تمام برچسب‌های UI به **فارسی** هستند (`dir="rtl"`)
- اعداد لاتین (`dir="ltr"`) برای خوانایی بهتر مقادیر عددی
- زمان با `date-fns/locale/fa-IR` نمایش داده می‌شود
- اخبار فارسی از RSS ایرنا، مهر، ایسنا در اولویت هستند
- فونت اصلی: **Vazirmatn** (بهترین فونت فارسی برای UI)
- تم تاریک: رنگ‌های سفارشی برای خوانایی در پس‌زمینه تاریک

---

## داده‌های واقعی

| داده | نماد/منبع |
|------|----------|
| Brent | Yahoo Finance `BZ=F` |
| Gold | Yahoo Finance `GC=F` |
| DXY | Yahoo Finance `DX-Y.NYB` |
| USD/IRR | provider قابل تنظیم یا ExchangeRate-API |
| Gold 18K | از Gold جهانی + نرخ USD/IRR |
| اخبار | RSS feeds (Google News + GDELT) |
| AIS | AISStream WebSocket (server-side) |

> کلید AIS فقط روی سرور نگه‌داری می‌شود. Browser هیچ‌وقت مستقیم به AISStream وصل نمی‌شود.

---

## امنیت

- API keyها **server-side** هستند — هیچ‌وقت به client ارسال نمی‌شوند
- External fetchها **timeout** دارند (12 ثانیه)
- WebSocket reconnect **محدود و exponential** است (حداکثر 30 ثانیه)
- داده‌های external قبل از ورود به UI **normalize** می‌شوند
- در Production باید **authentication/rate-limit** اضافه شود

---

## تست نهایی

```bash
npx tsc --noEmit           # بررسی type
npm run build              # بیلد
npm start                  # اجرا

curl http://127.0.0.1:3000/api/health   # health check
```

---

## داده‌های لحظه‌ای (بدون Mock)

**هیچ داده‌ی شبیه‌سازی‌شده‌ای (mock) در مسیر live وجود ندارد.**

| داده | رفتار در حالت live |
|------|-------------------|
| **شناورها** | مستقیم از AISStream دریافت می‌شوند. اگر AISStream در دسترس نباشد یا هیچ شناوری در viewport نباشد، نقشه خالی نمایش می‌دهد — هیچ شناورهای ساختگی نشان داده نمی‌شود. |
| **رویدادها** | از اخبار خبری استخراج می‌شوند. خبرهای `critical` یا `high` در دسته‌های Security/Geopolitics/Shipping/Hormuz به مارکرهای نقشه تبدیل می‌شوند. |
| **اخبار** | از فیدهای RSS (Google News + GDELT) + منابع فارسی (ایرنا، مهر، ایسنا) |
| **بازار** | از Yahoo Finance + ExchangeRate-API |

> کلید AIS فقط روی سرور نگه‌داری می‌شود. مرورگر هرگز مستقیماً به AISStream متصل نمی‌شود.

### مستندات

جزئیات کامل در پوشه‌ی [`docs/`](docs/):

| فایل | محتوا |
|------|-------|
| [docs/README.md](docs/README.md) | نمای کلی داکیومنت‌ها |
| [docs/architecture.md](docs/architecture.md) | معماری سیستم |
| [docs/features.md](docs/features.md) | راهنمای ویژگی‌ها |
| [docs/api.md](docs/api.md) | مرجع API و WebSocket |
| [docs/risk-engine.md](docs/risk-engine.md) | موتور ریسک |
| [docs/deployment.md](docs/deployment.md) | راهنمای استقرار |
| [docs/data-sources.md](docs/data-sources.md) | منابع داده |

---

## دستورات

```bash
npm run dev          # اجرای توسعه (hot reload)
npm run build        # بیلد تولید
npm start            # اجرای تولید
npm run lint         # بررسی کیفیت کد (ESLint)
```

---

## لایسنس

MIT License
