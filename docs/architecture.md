# 🏗️ Architecture — معماری سیستم

---

<div dir="rtl">

## فارسی

### نمای کلی معماری

سامانه هرمز از دو بخش اصلی تشکیل شده است:

1. **سرور سفارشی** (`server.mts`) — سرور HTTP با WebSocket دستی (بدون کتابخانه خارجی)
2. **کلاینت مرورگر** — SPA React با اتصال WebSocket زنده

### جریان داده

```
سرور:
  1. هر 30 ثانیه → دریافت داده بازار (Yahoo Finance)
  2. هر 60 ثانیه → دریافت اخبار (RSS + GDELT)
  3. لحظه‌ای → دریافت موقعیت شناورها (AISStream WebSocket)
  4. پس از هر آپدیت → محاسبه ریسک (risk-engine.ts)
  5. broadcast → ارسال پیام WebSocket به تمام کلاینت‌ها

مرورگر:
  6. DashboardLiveProvider → دریافت پیام → به‌روزرسانی state React
  7. کامپوننت‌ها → رندر مجدد با داده جدید
  8. /api/* → JSON endpoint برای مصرف‌کنندگان غیر-WebSocket
```

### فایل‌های اصلی سرور

| فایل | وظیفه |
|------|-------|
| `server.mts` | سرور HTTP سفارشی + WebSocket + حلقه‌های دریافت داده |
| `lib/live-store.ts` | فروشگاه حافظه‌ای (singleton روی `globalThis`) + broadcast |
| `lib/live-providers.ts` | تمام دریافت‌کننده‌های داده: Yahoo Finance, GDELT, RSS, AISStream |
| `lib/risk-engine.ts` | تابع خالص: KPI + شناور + اخبار → امتیاز ریسک 0-100 |
| `lib/types.ts` | تمام تایپ‌های TypeScript مشترک |

### فایل‌های اصلی کلاینت

| فایل | وظیفه |
|------|-------|
| `components/providers/DashboardLiveProvider.tsx` | اتصال WebSocket مرورگر با exponential backoff |
| `components/map/HormuzMap.tsx` | نقشه MapLibre با کلاستر شناورها و فیلترها |
| `hooks/useVessels.ts` | هوک React برای دریافت داده شناورها |
| `app/page.tsx` | صفحه اصلی داشبورد: هدر، KPI، نقشه، ریسک، اخبار |

</div>

---

<div dir="ltr">

## English

### Overview

The Hormuz system has two main components:

1. **Custom Server** (`server.mts`) — HTTP server with hand-rolled WebSocket
2. **Browser Client** — React SPA with live WebSocket connection

### Data Flow

```
Server:
  1. Every 30s → fetch market data (Yahoo Finance)
  2. Every 60s → fetch news (RSS + GDELT)
  3. Real-time  → receive vessel positions (AISStream WebSocket)
  4. After each update → calculate risk (risk-engine.ts)
  5. broadcast → push WebSocket messages to all clients

Browser:
  6. DashboardLiveProvider → receive message → update React state
  7. Components → re-render with new data
  8. /api/* → JSON endpoints for non-WS consumers
```

### Key Server Files

| File | Purpose |
|------|---------|
| `server.mts` | Custom HTTP server + WebSocket + data ingestion loops |
| `lib/live-store.ts` | In-memory global store (`globalThis`) + broadcast |
| `lib/live-providers.ts` | All data fetchers: Yahoo Finance, GDELT, RSS, AISStream |
| `lib/risk-engine.ts` | Pure function: KPI + vessels + news → risk score 0-100 |
| `lib/types.ts` | All shared TypeScript types |

### Key Client Files

| File | Purpose |
|------|---------|
| `components/providers/DashboardLiveProvider.tsx` | Browser WebSocket with exponential backoff |
| `components/map/HormuzMap.tsx` | MapLibre map with vessel clustering and filters |
| `hooks/useVessels.ts` | React hook for vessel data |
| `app/page.tsx` | Main dashboard page |

### Key Design Decisions

1. **Custom WebSocket** — no external library; hand-rolled framing, masking, ping/pong
2. **`globalThis` store** — survives Next.js hot reload in dev mode
3. **RTL-first** — `<html lang="fa" dir="rtl">`, all UI text in Farsi
4. **Server-side API keys** — browser never connects directly to AISStream

</div>
