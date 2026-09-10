# ✨ Features — ویژگی‌ها

---

<div dir="rtl">

## فارسی

### ۱. نقشه تعاملی

نقشه تعاملی هرمز با استفاده از MapLibre GL ساخته شده و شامل ویژگی‌های زیر است:

- **موقعیت لحظه‌ای شناورها** — دریافت مستقیم از AISStream WebSocket
- **کلاستر خودکار** — در سطوح زوم پایین، شناورها به صورت خودکار گروه‌بندی می‌شوند
- **فیلتر نوع کشتی** — فیلتر بر اساس نفتکش، کشتی باری، کشتی مسافربری و غیره
- **پاپ‌آپ شناور** — کلیک روی هر شناور اطلاعات جزئی (MMSI، نوع، سرعت، سمت) را نمایش می‌دهد
- **نمایش رویدادها** — مارکرهای رنگی برای رویدادهای امنیتی و ژئوپلیتیک روی نقشه

### ۲. شاخص‌های بازار (KPI Grid)

نمایش زنده شاخص‌های کلیدی بازار:

| شاخص | منبع | به‌روزرسانی |
|------|------|------------|
| نفت برنت (Brent) | Yahoo Finance `BZ=F` | هر 30 ثانیه |
| طلا (Gold) | Yahoo Finance `GC=F` | هر 30 ثانیه |
| شاخص دلار (DXY) | Yahoo Finance `DX-Y.NYB` | هر 30 ثانیه |
| نرخ دلار/ریال | ExchangeRate-API | هر 30 ثانیه |
| طلای 18 عیار | محاسبه از قیمت جهانی طلا + نرخ ارز | هر 30 ثانیه |

هر شاخص شامل:
- مقدار فعلی
- درصد تغییر
- نمودار sparkline
- نشان صعودی/نزولی

### ۳. ترافیک AIS کشتیرانی

- دریافت داده‌های AIS از AISStream.io از طریق WebSocket سمت سرور
- **فقط سمت سرور** — کلید API هرگز به مرورگر ارسال نمی‌شود
- بازخودکار اتصال با exponential backoff (1s → 2s → 4s → ... → 30s)
- حذف خودکار شناورهای قدیمی (بدون به‌روزرسانی بیش از 10 دقیقه)
- به‌روزرسانی شاخص ترافیک در real-time

### ۴. اخبار زنده

فید ترکیبی از منابع فارسی و انگلیسی:

**منابع فارسی:**
- ایرنا (IRNA)
- مهر (Mehr News)
- ایسنا (ISNA)
- Google News فارسی

**منابع انگلیسی:**
- Google News
- GDELT Project

**دسته‌بندی خودکار:**
- Security (امنیتی)
- Geopolitics (ژئوپلیتیک)
- Energy (انرژی)
- Shipping (کشتیرانی)
- Markets (بازارها)
- Hormuz (هورمز)

**طبقه‌بندی اهمیت:** low, medium, high, critical

### ۵. موتور ریسک

شاخص ریسک ترکیبی هرمز از 5 عامل وزن‌دار محاسبه می‌شود — برای جزئیات بیشتر به [risk-engine.md](risk-engine.md) مراجعه کنید.

### ۶. سناریوسازی (Scenario Lab)

شبیه‌سازی what-if در سمت کلاینت بدون نیاز به round-trip سرور:

- **شوک قیمت نفت** — تغییر درصدی قیمت برنت
- **شوک کشتیرانی** — تغییر درصدی ترافیک AIS
- محاسبه فوری تأثیر بر شاخص ریسک

### ۷. تم تاریک/روشن

- پشتیبانی کامل از حالت تاریک
- انتخاب خودکار بر اساس تنظیمات سیستم عامل
- رنگ‌های سفارشی برای خوانایی در هر دو حالت

### ۸. خروجی تصویر

- دانلود نقشه به‌صورت PNG
- دانلود کل داشبورد به‌صورت PNG
- استفاده از modern-screenshot برای تبدیل DOM به تصویر

### ۹. بومی‌سازی و راست‌چین (RTL)

- تمام برچسب‌های UI به **فارسی**
- اعداد لاتین برای خوانایی بهتر مقادیر عددی
- زمان با `date-fns/locale/fa-IR`
- فونت اصلی: **Vazirmatn**

</div>

---

<div dir="ltr">

## English

### 1. Interactive Map

Built with MapLibre GL:

- **Real-time vessel positions** — direct from AISStream WebSocket
- **Auto-clustering** — vessels group automatically at low zoom levels
- **Vessel-type filter** — filter by tanker, cargo, passenger, etc.
- **Vessel popup** — click any vessel for details (MMSI, type, speed, heading)
- **Event markers** — color-coded security and geopolitical event markers on the map

### 2. Market KPIs (KPI Grid)

Live display of key market indicators:

| Indicator | Source | Update Interval |
|-----------|--------|-----------------|
| Brent Crude | Yahoo Finance `BZ=F` | Every 30s |
| Gold | Yahoo Finance `GC=F` | Every 30s |
| DXY Index | Yahoo Finance `DX-Y.NYB` | Every 30s |
| USD/IRR Rate | ExchangeRate-API | Every 30s |
| 18K Gold | Calculated from global gold + FX rate | Every 30s |

Each indicator includes: current value, percentage change, sparkline chart, up/down indicator.

### 3. AIS Shipping Traffic

- Live vessel data from AISStream.io via server-side WebSocket
- **Server-side only** — API key never sent to browser
- Auto-reconnection with exponential backoff (1s → 2s → 4s → ... → 30s)
- Automatic stale vessel eviction (>10 min without update)
- Real-time traffic KPI updates

### 4. Live News

Combined feed from Persian and English sources:

**Persian Sources:** IRNA, Mehr News, ISNA, Google News FA
**English Sources:** Google News, GDELT Project

**Auto-categorization:** Security, Geopolitics, Energy, Shipping, Markets, Hormuz
**Importance levels:** low, medium, high, critical

### 5. Risk Engine

Composite risk score from 5 weighted factors — see [risk-engine.md](risk-engine.md) for details.

### 6. Scenario Lab

Client-side what-if simulation (no server round-trip):

- **Oil price shock** — adjust Brent price change percentage
- **Shipping disruption** — adjust AIS traffic change percentage
- Immediate risk score recalculation

### 7. Dark/Light Theme

- Full dark mode support
- Automatic system preference detection
- Custom colors for readability in both modes

### 8. Image Export

- Download map as PNG
- Download full dashboard as PNG
- Uses modern-screenshot for DOM-to-image conversion

### 9. Localization (RTL)

- All UI labels in **Farsi (Persian)**
- Latin numerals for better numeric readability
- Dates rendered with `date-fns/locale/fa-IR`
- Primary font: **Vazirmatn** (optimal Persian UI font)

</div>
