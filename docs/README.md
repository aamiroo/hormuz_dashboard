# 🌊 HORMUZ COMMAND — داشبورد پایش تنگه هرمز

---

<div dir="rtl">

## فارسی

**Hormuz Dashboard** یک داشبورد عملیاتی بلادرنگ (real-time) است که وضعیت تنگه هرمز — حیاتی‌ترین گلوگاه نفتی جهان — را در یک نگاه نمایش می‌دهد. این سامانه داده‌های خام از بازارهای مالی، AIS کشتیرانی، RSS اخبار فارسی و انگلیسی، و موتور ریسک را ترکیب کرده و از طریق WebSocket به صورت لحظه‌ای به مرورگر ارسال می‌کند.

### ویژگی‌های کلیدی

| بخش | توضیح |
|-----|-------|
| **نقشه تعاملی** | نمایش لحظه‌ای موقعیت شناورها روی نقشه MapLibre با کلاستر خودکار و فیلتر نوع کشتی |
| **شاخص‌های بازار** | قیمت نفت برنت، طلا، دلار آمریکا، شاخص DXY — با sparkline و تغییرات درصدی |
| **ترافیک AIS** | دریافت داده‌های AIS از AISStream با بازخودکار اتصال |
| **اخبار زنده** | فید ترکیبی فارسی (ایرنا، مهر، ایسنا) و انگلیسی از Google News و GDELT |
| **موتور ریسک** | محاسبه شاخص ریسک ترکیبی (0-100) از 5 عامل وزن‌دار |
| **سناریوسازی** | شبیه‌سازی تأثیر شوک نفت و کشتیرانی بر شاخص ریسک |
| **تم تاریک/روشن** | پشتیبانی کامل از حالت تاریک با انتخاب خودکار |
| **خروجی تصویر** | دانلود تصویر نقشه یا کل داشبورد به‌صورت PNG |

### فایل‌های داکیومنت

| فایل | عنوان |
|------|-------|
| [docs/architecture.md](architecture.md) | معماری سیستم |
| [docs/features.md](features.md) | توضیح کامل ویژگی‌ها |
| [docs/api.md](api.md) | مرجع API و WebSocket |
| [docs/risk-engine.md](risk-engine.md) | موتور ریسک |
| [docs/deployment.md](deployment.md) | راهنمای استقرار و پیکربندی |
| [docs/data-sources.md](data-sources.md) | منابع داده |

</div>

---

<div dir="ltr">

## English

**Hormuz Dashboard** is a real-time operational dashboard that displays the status of the Strait of Hormuz — the world's most critical oil chokepoint — at a glance. The system combines raw data from financial markets, AIS shipping, Persian/English RSS news, and a risk engine, delivering everything to the browser live via WebSocket.

### Key Features

| Section | Description |
|---------|-------------|
| **Interactive Map** | Real-time vessel positions on MapLibre with auto-clustering and vessel-type filters |
| **Market KPIs** | Brent crude, gold, US Dollar, DXY index — with sparklines and percentage changes |
| **AIS Traffic** | Live vessel data from AISStream with automatic reconnection |
| **Live News** | Combined Persian (IRNA, ISNA, Mehr) and English feeds from Google News and GDELT |
| **Risk Engine** | Composite risk score (0–100) from 5 weighted factors |
| **Scenario Lab** | What-if simulation of oil shock and shipping disruption on risk score |
| **Dark/Light Theme** | Full dark mode support with automatic system detection |
| **Image Export** | Download map or full dashboard as PNG |

### Documentation Files

| File | Title |
|------|-------|
| [docs/architecture.md](architecture.md) | System Architecture |
| [docs/features.md](features.md) | Detailed Feature Guide |
| [docs/api.md](api.md) | API & WebSocket Reference |
| [docs/risk-engine.md](risk-engine.md) | Risk Engine Deep Dive |
| [docs/deployment.md](deployment.md) | Deployment & Configuration Guide |
| [docs/data-sources.md](data-sources.md) | Data Sources & Providers |

### Tech Stack

| Technology | Version | Purpose |
|-----------|---------|---------|
| Next.js | 16 | Framework (App Router) |
| React | 19 | UI Components |
| TypeScript | 5 | Type Safety |
| Tailwind CSS | 4 | Styling |
| MapLibre GL | 6 | Mapping |
| Recharts | 3 | Charts |
| WebSocket | — | Real-time data push |
| Node.js | 22+ | Server runtime |

</div>
