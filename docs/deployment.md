# راهنمای استقرار — Deployment Guide

---

<div dir="rtl">

## فارسی — راهنمای نصب و پیکربندی

### پیش‌نیازها

- **Node.js** 22+ (برای پشتیبانی از WebSocket بومی)
- **npm** یا **yarn**
- کلید API **AISStream** (اختیاری — برای داده شناورها)

### نصب

```bash
# کلون کردن پروژه
git clone <repo-url>
cd hd

# نصب وابستگی‌ها
npm install
```

### پیکربندی (`.env.local`)

ایجاد فایل `.env.local` در ریشه پروژه:

```env
# حالت داده: live یا mock
DATA_MODE=live

# پورت سرور
PORT=3000

# آدرس bind
BIND_HOST=0.0.0.0

# کلید AISStream (اختیاری — فقط برای داده شناور)
AISSTREAM_API_KEY=your_key_here

# Upstash Redis (اختیاری — برای production)
UPSTASH_REDIS_REST_URL=
UPSTASH_REDIS_REST_TOKEN=
```

### اجرای توسعه

```bash
npm run dev
```

سرور روی `http://localhost:3000` اجرا می‌شود. تغییرات کد به صورت hot reload اعمال می‌شوند.

### بیلد و اجرای تولید

```bash
npm run build    # بیلد Next.js
npm start        # اجرای سرور production
```

### بررسی نهایی

```bash
curl http://127.0.0.1:3000/api/health   # health check
```

پاسخ مورد انتظار:
```json
{
  "status": "ok",
  "uptime": 12345,
  "clients": 0,
  "vessels": 0
}
```

### دستورات مفید

| دستور | توضیح |
|-------|-------|
| `npm run dev` | اجرای توسعه با hot reload |
| `npm run build` | بیلد تولید |
| `npm start` | اجرای تولید |
| `npm run lint` | بررسی کیفیت کد (ESLint) |
| `npm test` | اجرای تست‌ها |

### نکات امنیتی

- کلیدهای API **فقط سمت سرور** نگه‌داری می‌شوند
- مرورگر **هرگز** مستقیم به AISStream وصل نمی‌شود
- External fetchها **timeout 12 ثانیه** دارند
- WebSocket reconnect **exponential و محدود** است

</div>

---

<div dir="ltr">

## English — Installation & Configuration

### Prerequisites

- **Node.js** 22+ (for native WebSocket support)
- **npm** or **yarn**
- **AISStream** API key (optional — for vessel data)

### Installation

```bash
git clone <repo-url>
cd hd
npm install
```

### Configuration (`.env.local`)

Create `.env.local` in the project root:

```env
# Data mode: live or mock
DATA_MODE=live

# Server port
PORT=3000

# Bind address
BIND_HOST=0.0.0.0

# AISStream key (optional — for vessel data only)
AISSTREAM_API_KEY=your_key_here

# Upstash Redis (optional — for production)
UPSTASH_REDIS_REST_URL=
UPSTASH_REDIS_REST_TOKEN=
```

### Development

```bash
npm run dev
```

Server runs at `http://localhost:3000` with hot reload.

### Production Build

```bash
npm run build    # Build Next.js
npm start        # Run production server
```

### Health Check

```bash
curl http://127.0.0.1:3000/api/health
```

Expected response:
```json
{
  "status": "ok",
  "uptime": 12345,
  "clients": 0,
  "vessels": 0
}
```

### Commands

| Command | Description |
|---------|-------------|
| `npm run dev` | Development with hot reload |
| `npm run build` | Production build |
| `npm start` | Production server |
| `npm run lint` | ESLint code quality check |
| `npm test` | Run tests |

### Security Notes

- API keys kept **server-side only**
- Browser **never** connects directly to AISStream
- External fetches have **12-second timeout**
- WebSocket reconnect uses **exponential backoff**

</div>
