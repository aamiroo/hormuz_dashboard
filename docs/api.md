# 📡 API & WebSocket Reference — مرجع API و WebSocket

---

<div dir="rtl">

## فارسی

### REST API

سرور هرمز چندین endpoint ساده REST ارائه می‌دهد:

#### `GET /api/health`

بررسی سلامت سرور.

```json
{
  "status": "ok",
  "uptime": 12345,
  "clients": 2,
  "vessels": 140
}
```

#### `GET /api/vessels`

دریافت آخرین snapshot شناورها و رویدادها.

```json
{
  "vessels": {
    "data": { "type": "FeatureCollection", "features": [...] },
    "stale": false,
    "source": "live",
    "fetchedAt": "2025-01-15T12:00:00.000Z"
  },
  "events": {
    "data": [...],
    "stale": false,
    "source": "live",
    "fetchedAt": "2025-01-15T12:00:00.000Z"
  }
}
```

#### `GET /api/prices`

دریافت قیمت‌های بازار و KPIها.

#### `GET /api/news`

دریافت آخرین اخبار.

### WebSocket Protocol

اتصال WebSocket به همان سرور HTTP (پورت 3000) از طریق `ws://` یا `wss://`.

#### پیام‌های سرور → کلاینت

| نوع پیام | توضیح | داده |
|----------|-------|------|
| `snapshot` | ارسال کامل state پس از اتصال | `DashboardSnapshot` |
| `price.update` | به‌روزرسانی شاخص‌های بازار | `{ kpis, priceSeries }` |
| `vessels.update` | به‌روزرسانی شناورها | `VesselCollection` |
| `news.new` | اخبار جدید | `NewsItem[]` |
| `event.new` | رویدادهای ژئوپلیتیک جدید | `RegionEvent[]` |
| `risk.update` | به‌روزرسانی شاخص ریسک | `{ risk, history }` |
| `status.update` | وضعیت سیستم | `SystemStatus` |

#### پیام کلاینت → سرور

| نوع پیام | توضیح |
|----------|-------|
| `bbox.update` | ارسال viewport نقشه برای AISStream |

### فرمت پیام‌ها

**Snapshot (اتصال اولیه):**
```json
{
  "type": "snapshot",
  "data": {
    "kpis": [...],
    "priceSeries": [...],
    "vessels": { "type": "FeatureCollection", "features": [...] },
    "events": [...],
    "news": [...],
    "risk": { "score": 45, "level": "ELEVATED", "contributors": [...] },
    "status": { "market": "LIVE", "ais": "LIVE", "news": "LIVE" }
  }
}
```

**News Update:**
```json
{
  "type": "news.new",
  "data": [
    {
      "id": "abc123",
      "titleFa": "$title_farsi",
      "titleEn": "title_english",
      "sourceFa": "ایرنا",
      "url": "https://...",
      "publishedAt": "2025-01-15T12:00:00.000Z",
      "category": "Security",
      "importance": "high"
    }
  ]
}
```

</div>

---

<div dir="ltr">

## English

### REST API

#### `GET /api/health`

Health check endpoint.

```json
{
  "status": "ok",
  "uptime": 12345,
  "clients": 2,
  "vessels": 140
}
```

#### `GET /api/vessels`

Returns latest vessel and event snapshot.

```json
{
  "vessels": {
    "data": { "type": "FeatureCollection", "features": [...] },
    "stale": false,
    "source": "live",
    "fetchedAt": "2025-01-15T12:00:00.000Z"
  },
  "events": {
    "data": [...],
    "stale": false,
    "source": "live",
    "fetchedAt": "2025-01-15T12:00:00.000Z"
  }
}
```

#### `GET /api/prices`

Returns market prices and KPIs.

#### `GET /api/news`

Returns latest news items.

### WebSocket Protocol

Connect via `ws://` or `wss://` to the same HTTP server (port 3000).

#### Server → Client Messages

| Message Type | Description | Payload |
|-------------|-------------|---------|
| `snapshot` | Full state on connect | `DashboardSnapshot` |
| `price.update` | Market KPI update | `{ kpis, priceSeries }` |
| `vessels.update` | Vessel positions | `VesselCollection` |
| `news.new` | New news items | `NewsItem[]` |
| `event.new` | Geo-political events | `RegionEvent[]` |
| `risk.update` | Risk score update | `{ risk, history }` |
| `status.update` | System status | `SystemStatus` |

#### Client → Server Messages

| Message Type | Description |
|-------------|-------------|
| `bbox.update` | Map viewport bbox for AISStream |

### Message Formats

**Snapshot (initial connection):**
```json
{
  "type": "snapshot",
  "data": {
    "kpis": [...],
    "priceSeries": [...],
    "vessels": { "type": "FeatureCollection", "features": [...] },
    "events": [...],
    "news": [...],
    "risk": { "score": 45, "level": "ELEVATED", "contributors": [...] },
    "status": { "market": "LIVE", "ais": "LIVE", "news": "LIVE" }
  }
}
```

### Connection Behavior

- **Auto-reconnect** with exponential backoff: 1s → 2s → 4s → ... → 30s max
- **Snapshot on connect** — full state sent immediately after WebSocket handshake
- **Incremental updates** — only changed data pushed after initial snapshot
- **Stale vessel eviction** — vessels with no update in 10+ minutes removed automatically

</div>
