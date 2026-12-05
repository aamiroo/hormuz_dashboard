# API Reference

## REST Endpoints

The custom server serves Next.js routes and the API routes below.

### `GET /api/health`

Returns service health based on the current in-memory status.

Example response:

```json
{
  "ok": true,
  "health": "healthy",
  "services": {
    "market": "LIVE",
    "ais": "OFFLINE",
    "news": "LIVE",
    "websocket": "CONNECTED",
    "risk": "LIVE",
    "updatedAt": "2026-01-01T00:00:00.000Z"
  },
  "updatedAt": "2026-01-01T00:00:00.000Z"
}
```

`health` is `healthy`, `degraded`, or `unhealthy`.

### `GET /api/prices`

Returns market KPIs and price series.

```json
{
  "kpis": {
    "data": [],
    "stale": false,
    "source": "live",
    "fetchedAt": "2026-01-01T00:00:00.000Z"
  },
  "series": {
    "data": [],
    "stale": false,
    "source": "live",
    "fetchedAt": "2026-01-01T00:00:00.000Z"
  }
}
```

### `GET /api/vessels`

Returns vessel and event data.

```json
{
  "vessels": {
    "data": {
      "type": "FeatureCollection",
      "features": [],
      "meta": { "count": 0, "updatedAt": "2026-01-01T00:00:00.000Z", "source": "aisstream" }
    },
    "stale": true,
    "source": "cache",
    "fetchedAt": "2026-01-01T00:00:00.000Z"
  },
  "events": {
    "data": [],
    "stale": false,
    "source": "live",
    "fetchedAt": "2026-01-01T00:00:00.000Z"
  }
}
```

### `GET /api/news`

Returns the latest news items.

```json
{
  "data": [],
  "stale": false,
  "source": "live",
  "fetchedAt": "2026-01-01T00:00:00.000Z"
}
```

## WebSocket

- Endpoint: `ws://<host>:<port>/ws/dashboard`
- Transport: custom RFC 6455 implementation in `server.mts`
- Initial message: full `snapshot`
- Subsequent messages: incremental updates

### Server to Client

| Type | Payload | Description |
|------|---------|-------------|
| `snapshot` | `DashboardSnapshot` | Full current state after connection |
| `price.update` | `{ kpis, priceSeries }` | Market KPI/series update |
| `vessels.update` | `VesselCollection` | Vessel positions update |
| `event.new` | `RegionEvent[]` | Event markers update |
| `news.new` | `NewsItem[]` | News update |
| `risk.update` | `{ risk, history }` | Risk score and history update |
| `status.update` | `SystemStatus` | Service status update |

### Client to Server

| Type | Payload | Description |
|------|---------|-------------|
| `ais.bbox` | `{ bbox: [[south, west], [north, east]] }` | Viewport bounds for AIS subscription |

Example:

```json
{
  "type": "ais.bbox",
  "bbox": [[25.0, 54.5], [27.5, 57.5]]
}
```

## Limits and Behavior

- WebSocket message size limit: 1 MiB.
- Bbox updates are rate-limited and validated (bounds, order, area, movement threshold).
- Server sends ping frames periodically; dead connections are cleaned up.
- Browser reconnect uses exponential backoff (1s up to 30s).
- Vessel broadcasts are rate-limited; stale vessels are evicted after 10 minutes.
