# منابع داده — Data Sources

---

<div dir="rtl">

## فارسی — منابع داده

### نمای کلی

تمام داده‌های داشبورد هرمز از **منابع واقعی** دریافت می‌شوند. هیچ داده ساختگی (mock) در مسیر live وجود ندارد.

### منابع داده

| داده | نماد | منبع | پروتکل | به‌روزرسانی |
|------|------|------|--------|------------|
| نفت برنت | `BZ=F` | Yahoo Finance | HTTPS | هر 30 ثانیه |
| طلا | `GC=F` | Yahoo Finance | HTTPS | هر 30 ثانیه |
| شاخص دلار | `DX-Y.NYB` | Yahoo Finance | HTTPS | هر 30 ثانیه |
| نرخ دلار/ریال | — | ExchangeRate-API | HTTPS | هر 30 ثانیه |
| شناورها | — | AISStream.io | WebSocket | لحظه‌ای |
| اخبار فارسی | — | IRNA, Mehr, ISNA, Google News | RSS | هر 60 ثانیه |
| اخبار انگلیسی | — | Google News, GDELT | RSS + JSON | هر 60 ثانیه |

### Yahoo Finance

```
endpoint: https://query1.finance.yahoo.com/v8/finance/chart/{symbol}
tickers:
  - BZ=F       → Brent Crude Oil
  - GC=F       → Gold Futures
  - DX-Y.NYB   → US Dollar Index (DXY)
timeout: 12s
```

داده‌ها شامل قیمت فعلی، تغییر درصدی، و تاریخچه قیمت هستند.

### AISStream

```
endpoint: wss://stream.aisstream.io/v0/stream
protocol: WebSocket (JSON)
auth: API key در پیام اتصال
```

- سمت سرور اتصال برقرار می‌شود
- مرورگر viewport (bbox) را به سرور ارسال می‌کند
- سرور فیلتر را به AISStream ارسال می‌کند
- موقعیت شناورها (MMSI، مختصات، سرعت، سمت، نوع) دریافت می‌شود

### RSS Feeds

**فارسی:**
| منبع | فرمت |
|------|------|
| ایرنا (IRNA) | RSS 2.0 |
| مهر (Mehr News) | RSS 2.0 |
| ایسنا (ISNA) | RSS 2.0 |
| Google News فارسی | RSS 2.0 |

**انگلیسی:**
| منبع | فرمت |
|------|------|
| Google News | RSS 2.0 |
| GDELT | JSON API |

### GDELT Project

```
endpoint: https://api.gdeltproject.org/api/v2/doc/doc
param: query=Strait of Hormuz OR هرمز
format: JSON
```

GDELT اخبار ژئوپلیتیک را از سراسر جهان جمع‌آوری و دسته‌بندی می‌کند.

### دسته‌بندی خودکار اخبار

اخبار با regex در هر دو زبان فارسی و انگلیسی دسته‌بندی می‌شوند:

| دسته | کلمات کلیدی فارسی | کلمات کلیدی انگلیسی |
|------|-------------------|---------------------|
| Security | نظامی، ترور، حمله، بمب | military, terror, attack, missile |
| Geopolitics | تحریم، دیپلماسی، مذاکره | sanctions, diplomacy, nuclear |
| Energy | نفت، گاز، اوپک، پالایشگاه | oil, gas, OPEC, refinery |
| Shipping | کشتی، نفتکش، بندر، بارگیری | ship, tanker, port, cargo |
| Hormuz | هرمز، تنگه، خلیج فارس | Hormuz, strait, Persian Gulf |

### طبقه‌بندی اهمیت

هر خبر بر اساس نوع و دسته‌بندی سطح اهمیت دریافت می‌کند:

| سطح | شرط |
|------|------|
| `critical` | اخبار امنیتی فوری یا تحولات بزرگ Hormuz |
| `high` | اخبار ژئوپلیتیک مهم یا تغییرات بازار |
| `medium` | اخبار معمولی انرژی و کشتیرانی |
| `low` | سایر اخبار |

</div>

---

<div dir="ltr">

## English — Data Sources

### Overview

All dashboard data comes from **live sources**. No mock data exists in the live pipeline.

### Data Sources

| Data | Symbol | Source | Protocol | Update Interval |
|------|--------|--------|----------|-----------------|
| Brent Crude | `BZ=F` | Yahoo Finance | HTTPS | Every 30s |
| Gold | `GC=F` | Yahoo Finance | HTTPS | Every 30s |
| DXY Index | `DX-Y.NYB` | Yahoo Finance | HTTPS | Every 30s |
| USD/IRR Rate | — | ExchangeRate-API | HTTPS | Every 30s |
| Vessels | — | AISStream.io | WebSocket | Real-time |
| Persian News | — | IRNA, Mehr, ISNA, Google News | RSS | Every 60s |
| English News | — | Google News, GDELT | RSS + JSON | Every 60s |

### Yahoo Finance

```
endpoint: https://query1.finance.yahoo.com/v8/finance/chart/{symbol}
tickers:
  - BZ=F       → Brent Crude Oil
  - GC=F       → Gold Futures
  - DX-Y.NYB   → US Dollar Index (DXY)
timeout: 12s
```

### AISStream

```
endpoint: wss://stream.aisstream.io/v0/stream
protocol: WebSocket (JSON)
auth: API key in connection message
```

- Server-side connection only
- Client sends viewport bbox to server
- Server forwards filter to AISStream
- Receives: MMSI, coordinates, speed, heading, vessel type

### RSS Feeds

**Persian:** IRNA, Mehr News, ISNA, Google News FA (RSS 2.0)
**English:** Google News, GDELT (RSS 2.0 + JSON API)

### GDELT Project

```
endpoint: https://api.gdeltproject.org/api/v2/doc/doc
query: "Strait of Hormuz"
format: JSON
```

### Auto-categorization

News items are classified via regex in both Farsi and English into: Security, Geopolitics, Energy, Shipping, Hormuz.

### Importance Levels

| Level | Condition |
|-------|-----------|
| `critical` | Urgent security events or major Hormuz developments |
| `high` | Significant geopolitical news or market shifts |
| `medium` | Routine energy and shipping news |
| `low` | Other news |

</div>
