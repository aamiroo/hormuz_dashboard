# راهنمای ویژگی‌ها — Features Guide

---

<div dir="rtl">

## ۱. نقشه تعاملی دریایی

نقشه تعاملی هرمز با استفاده از MapLibre GL ساخته شده و شامل ویژگی‌های زیر است:

- **موقعیت لحظه‌ای شناورها** — دریافت مستقیم از AISStream WebSocket
- **کلاستر خودکار** — در سطوح زوم پایین، شناورها به صورت خودکار گروه‌بندی می‌شوند
- **فیلتر نوع کشتی** — فیلتر بر اساس نفتکش، کشتی باری، کشتی مسافربری و غیره
- **پاپ‌آپ شناور** — کلیک روی هر شناور اطلاعات جزئی (MMSI، نوع، سرعت، سمت) را نمایش می‌دهد
- **نمایش رویدادها** — مارکرهای رنگی برای رویدادهای امنیتی و ژئوپلیتیک روی نقشه

## ۲. شاخص‌های بازار (KPI Grid)

نمایش زنده شاخص‌های کلیدی بازار:

| شاخص | منبع | به‌روزرسانی |
|------|------|------------|
| نفت برنت (Brent) | Yahoo Finance `BZ=F` | هر 30 ثانیه |
| طلای جهانی (Gold) | Yahoo Finance `GC=F` | هر 30 ثانیه |
| طلای ۱۸ عیار | محاسبه از قیمت جهانی طلا + نرخ ارز | هر 30 ثانیه |
| دلار آمریکا (USD/IRR) | ExchangeRate-API | هر 30 ثانیه |
| USDT/تومان | Nobitex | هر 30 ثانیه |
| شاخص دلار (DXY) | Yahoo Finance `DX-Y.NYB` | هر 30 ثانیه |
| ترافیک کشتی‌ها | AISStream | لحظه‌ای |

هر شاخص شامل: مقدار فعلی، درصد تغییر، نمودار sparkline، نشان صعودی/نزولی

## ۳. تحلیل بازار (Market Insight Drawer)

با کلیک روی هر KPI، پنل جزئیات باز می‌شود:

- **نمودار زنده** با بازه‌های 1H / 1D / 1W
- **تغییرات اثر ریسک** — تأثیر هر شاخص روی شاخص ریسک ترکیبی
- **هشدار قیمت** — تنظیم قیمت هدف و دریافت هشدار
- **لیست تماشا** — افزودن شاخص به لیست تماشا

## ۴. ترافیک AIS کشتیرانی

- دریافت داده‌های AIS از AISStream.io از طریق WebSocket سمت سرور
- **فقط سمت سرور** — کلید API هرگز به مرورگر ارسال نمی‌شود
- بازخودکار اتصال با exponential backoff (1s → 2s → 4s → ... → 30s)
- حذف خودکار شناورهای قدیمی (بدون به‌روزرسانی بیش از ۱۰ دقیقه)

## ۵. اخبار زنده

فید ترکیبی از منابع فارسی و انگلیسی با دسته‌بندی خودکار و فیلتر زبان.

## ۶. موتور ریسک

شاخص ریسک ترکیبی هرمز از ۵ عامل وزن‌دار محاسبه می‌شود — برای جزئیات بیشتر به [risk-engine.md](risk-engine.md) مراجعه کنید.

## ۷. سناریوسازی (Scenario Lab)

شبیه‌سازی what-if در سمت کلاینت بدون نیاز به round-trip سرور:

- **شوک قیمت نفت** — تغییر درصدی قیمت برنت
- **شوک کشتیرانی** — تغییر درصدی ترافیک AIS
- محاسبه فوری تأثیر بر شاخص ریسک

## ۸. دروازه خلیج فارس (Knowledge Section)

بخش دانش تعاملی با دو تب:

- **تنگه هرمز** — اهمیت استراتژیک، تاریخچه و آمار
- **خلیج فارس** — جغرافیا، اقتصاد و تأثیر بر بازار جهانی

محتوا به صورت Markdown از `/note/` بارگذاری می‌شود و از زبان فعال UI پشتیبانی می‌کند.

## ۹. بومی‌سازی دوزبانه (i18n)

- رابط کاربری فارسی و انگلیسی با RTL/LTR خودکار
- بیش از ۱۰۰ رشته ترجمه در `lib/i18n.tsx`
- زبان انتخابی در `localStorage` ذخیره می‌شود
- فونت اصلی: **Vazirmatn**

## ۱۰. تم تاریک/روشن

- پشتیبانی کامل از حالت تاریک
- انتخاب خودکار بر اساس تنظیمات سیستم عامل
- رنگ‌های سفارشی برای خوانایی در هر دو حالت

## ۱۱. خروجی تصویر

- دانلود نقشه به‌صورت PNG
- دانلود کل داشبورد به‌صورت PNG
- استفاده از modern-screenshot برای تبدیل DOM به تصویر

</div>

---

<div dir="ltr">

## 1. Interactive Maritime Map

Built with MapLibre GL:

- **Real-time vessel positions** — direct from AISStream WebSocket
- **Auto-clustering** — vessels group automatically at low zoom levels
- **Vessel-type filter** — filter by tanker, cargo, passenger, military, fishing
- **Vessel popup** — click any vessel for details (MMSI, type, speed, heading)
- **Event markers** — color-coded security and geopolitical event markers on the map

## 2. Market KPIs (KPI Grid)

Live display of key market indicators:

| Indicator | Source | Update Interval |
|-----------|--------|-----------------|
| Brent Crude | Yahoo Finance `BZ=F` | Every 30s |
| Gold | Yahoo Finance `GC=F` | Every 30s |
| 18K Gold | Calculated from global gold + FX rate | Every 30s |
| USD/IRR | ExchangeRate-API | Every 30s |
| USDT/IRT | Nobitex | Every 30s |
| DXY Index | Yahoo Finance `DX-Y.NYB` | Every 30s |
| Vessel Traffic | AISStream | Real-time |

Each indicator includes: current value, percentage change, sparkline chart, up/down indicator.

## 3. Market Insight Drawer

Click any KPI to open a detailed panel:

- **Live chart** with 1H / 1D / 1W ranges
- **Risk impact** — effect of each indicator on composite risk score
- **Price alert** — set target price and receive alerts
- **Watchlist** — add indicator to watchlist

## 4. AIS Shipping Traffic

- Live vessel data from AISStream.io via server-side WebSocket
- **Server-side only** — API key never sent to browser
- Auto-reconnection with exponential backoff (1s → 2s → 4s → ... → 30s)
- Automatic stale vessel eviction (>10 min without update)

## 5. Live News

Combined feed from Persian and English sources with auto-categorization and language filter.

## 6. Risk Engine

Composite risk score from 5 weighted factors — see [risk-engine.md](risk-engine.md) for details.

## 7. Scenario Lab

Client-side what-if simulation (no server round-trip):

- **Oil price shock** — adjust Brent price change percentage
- **Shipping disruption** — adjust AIS traffic change percentage
- Immediate risk score recalculation

## 8. Gateway to the Persian Gulf (Knowledge Section)

Interactive knowledge section with two tabs:

- **Strait of Hormuz** — strategic importance, history and statistics
- **Persian Gulf** — geography, economy and global market impact

Content loaded from `/note/` as Markdown, supports active UI language.

## 9. Bilingual i18n

- Farsi and English UI with automatic RTL/LTR
- 100+ translation strings in `lib/i18n.tsx`
- Language preference saved in `localStorage`
- Primary font: **Vazirmatn**

## 10. Dark/Light Theme

- Full dark mode support
- Automatic system preference detection
- Custom colors for readability in both modes

## 11. Image Export

- Download map as PNG
- Download full dashboard as PNG
- Uses modern-screenshot for DOM-to-image conversion

</div>
