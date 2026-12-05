<div align="center">

# HORMUZ COMMAND

### Strait of Hormuz Real-Time Dashboard

Real-time operational view of energy markets, shipping traffic, and geopolitical risk around the Strait of Hormuz.

![Next.js](https://img.shields.io/badge/Next.js-16.2-black?logo=next.js)
![React](https://img.shields.io/badge/React-19.2-61dafb?logo=react)
![TypeScript](https://img.shields.io/badge/TypeScript-5.7-3178c6?logo=typescript)
![Tailwind CSS](https://img.shields.io/badge/Tailwind-4.3-06b6d4?logo=tailwindcss)
![MapLibre](https://img.shields.io/badge/MapLibre-6.3-333?logo=maplibre)
![Node.js](https://img.shields.io/badge/Node.js-22.7%2B-339933?logo=node.js)
![License](https://img.shields.io/badge/license-GPL--3.0-blue)

</div>

---

## Overview

**Hormuz Dashboard** is a real-time operational dashboard for the Strait of Hormuz. Market data, AIS shipping positions, Persian/English news, and risk signals are collected server-side and delivered to the browser over one WebSocket connection.

- The live server path does not inject generated mock data into the live snapshot.
- The AISStream key stays server-side; the browser never connects directly to the AIS provider.
- The UI defaults to Farsi/RTL and can switch to English/LTR.
- The map uses MapLibre GL with vessel symbols, vessel-type filters, event markers, and optional overlays.

---

## Features

| Area | Description |
|------|-------------|
| **Interactive maritime map** | AISStream vessel positions, color-coded vessel symbols, type filters (tanker, cargo, passenger, fishing, military), vessel details popup, and event markers |
| **Map layers** | Toggleable vessel-density heatmap, shipping routes, ports, terminals, and risk zones |
| **Market KPIs** | Brent crude, world gold, 18K gold, Bitcoin, USDT/IRT, DXY, and vessel traffic |
| **Market insight drawer** | Per-indicator chart with 1H/1D/1W ranges, risk impact, and a locally stored price alert |
| **AIS traffic** | On-demand viewport subscription, exponential-backoff reconnect, stale-vessel eviction, and rate-limited broadcasts |
| **Live news** | GDELT and RSS feeds, including Persian sources and Google News, with automatic category/importance classification and a critical-news modal |
| **Risk engine** | Composite 0-100 score from five weighted factors, plus a bounded history chart |
| **Knowledge gateway** | Interactive Markdown section about the Strait of Hormuz and the Persian Gulf, available in Farsi and English |
| **Bilingual UI** | Farsi/English with RTL/LTR support, Vazirmatn and IBM Plex Mono fonts, and persisted locale selection |
| **Dark/light theme** | System preference detection plus persisted user choice |
| **PNG export** | Download the map canvas or the full dashboard as a PNG with a watermark |
| **Status ticker and sidebar** | Service status, last-update times, fleet composition, section navigation, and a critical-news shortcut |

---

## Tech Stack

| Technology | Version | Purpose |
|------------|---------|---------|
| **Next.js** | 16.2 | App Router and custom server |
| **React** | 19.2 | UI |
| **TypeScript** | 5.7 | Type safety |
| **Tailwind CSS** | 4.3 | Styling |
| **MapLibre GL / react-map-gl** | 6.3 / 8.1 | Interactive map |
| **Recharts** | 3.10 | Market and risk charts |
| **ws** | 8.21 | Upstream AISStream client |
| **modern-screenshot** | 4.6 | Full-dashboard PNG export |
| **Node.js** | 22.7+ | Server runtime; the Docker image uses `node:26-alpine` |
| **WebSocket** | custom RFC 6455 server | Browser updates at `/ws/dashboard` |

The browser-facing WebSocket server in `server.mts` handles RFC 6455 frames directly. The `ws` package is used only for the upstream connection to AISStream.

---

## Quick Start

### Prerequisites

- **Node.js** >= 22.7, for `--experimental-strip-types` and `--experimental-transform-types`
- **npm** >= 9
- An **AISStream** API key (optional; without it the vessel layer remains empty)

### Install and run

```bash
git clone <repo-url>
cd hd

npm install

cp .env.example .env.local
# Set AISSTREAM_API_KEY to enable live vessel data

npm run dev
```

Dashboard: `http://localhost:3000`

WebSocket: `ws://localhost:3000/ws/dashboard`

```bash
# Production
npm run build
npm start
```

The `dev` and `start` scripts use `--env-file=.env.local`; that file must exist.

### Docker

```bash
docker compose up --build

# Or:
docker build -t hormuz-dashboard .
docker run --rm -p 3000:3000 --env-file .env.local hormuz-dashboard
```

`docker-compose.yml` publishes `${HOST_PORT:-3000}` and optionally reads `.env.local`.

---

## Data Flow

```text
server.mts
  |-- Yahoo Finance / Nobitex / estjt.ir / CoinGecko -> KPIs and price series
  |-- GDELT + RSS -> news, classification, and map events
  |-- AISStream (WebSocket) -> vessel positions
  |-- risk-engine.ts -> RiskSnapshot
  `-- live-store.ts (globalThis) -> broadcast on /ws/dashboard
                                  `-- REST: /api/health, /api/prices, /api/vessels, /api/news
```

1. The server refreshes market data at the `MARKET_REFRESH_MS` interval (default 30 seconds) and news at the `NEWS_REFRESH_MS` interval (default 60 seconds).
2. AISStream connects only after the browser sends a viewport bbox. The client sends `ais.bbox` on map load and after meaningful pan/zoom changes.
3. Market, news, and vessel updates recalculate the risk snapshot.
4. Typed updates are broadcast over WebSocket. The REST endpoints return the same in-memory snapshot.
5. `DashboardLiveProvider` updates React state without a page refresh.

---

## Live Data Sources

| Data | Source | Behavior |
|------|--------|----------|
| **Brent crude** | Yahoo Finance `BZ=F` | Refreshed every 30 seconds; transient failures retry after 5 and 15 seconds |
| **World gold** | Yahoo Finance `GC=F` | Refreshed every 30 seconds |
| **Dollar index** | Yahoo Finance `DX-Y.NYB` | Refreshed every 30 seconds |
| **18K gold** | estjt.ir | Toman per gram; uses the site's JSON endpoint with an HTML fallback |
| **USDT/IRT** | Nobitex `USDTIRT` | Last trade plus bid/ask |
| **Bitcoin** | CoinGecko | Current price and 30-day history |
| **Vessel traffic** | AISStream | Count of live vessels in the current viewport |
| **News** | GDELT and RSS (IRNA, Mehr, ISNA, Google News) | Up to 40 items, up to 72 hours old, with automatic classification |
| **Map events** | Derived from high/critical news in Security, Geopolitics, Shipping, and Hormuz categories | Marker positions are illustrative within the Strait area, not geocoded event locations |

If AISStream has no key or no receiver coverage for a viewport, the vessel layer stays empty. No generated vessels are displayed. News event markers also use illustrative positions.

---

## Risk Engine

`lib/risk-engine.ts` is a pure calculation:

| Factor | Cap | Formula |
|--------|-----|---------|
| News urgency | 25 | `critical * 9 + high * 3` |
| Shipping density | 25 | `round(max(0, vessels - 20) / 5)` |
| Brent movement | 20 | `round(abs(brent.changePct) * 3)` |
| DXY signal | 10 | `round(abs(dxy.changePct) * 2)` |
| Security/geopolitics news | 20 | `round(securityCount * 1.5)` |

```text
raw = (news + shipping + oil + dxy + geopolitics) * 0.95
score = clamp(round(raw), 0, 100)
```

| Level | Range |
|-------|-------|
| LOW | <= 20 |
| MODERATE | <= 40 |
| ELEVATED | <= 60 |
| HIGH | <= 80 |
| CRITICAL | > 80 |

---

## API and WebSocket

### REST

```text
GET /api/health   -> { ok, health, services: { market, ais, news, risk, websocket }, updatedAt }
GET /api/prices   -> { kpis: DataEnvelope, series: DataEnvelope }
GET /api/vessels  -> { vessels: DataEnvelope, events: DataEnvelope }
GET /api/news     -> DataEnvelope<NewsItem[]>
```

`DataEnvelope<T>` has the shape `{ data, stale, source: "live" | "cache" | "mock", fetchedAt }`.

### WebSocket: `ws://<host>/ws/dashboard`

**Server to client**

```json
{ "type": "snapshot",       "data": DashboardSnapshot }
{ "type": "price.update",   "data": { "kpis": [], "priceSeries": [] } }
{ "type": "vessels.update", "data": VesselCollection }
{ "type": "event.new",      "data": RegionEvent[] }
{ "type": "news.new",       "data": NewsItem[] }
{ "type": "risk.update",    "data": { "risk": {}, "history": [] } }
{ "type": "status.update",  "data": SystemStatus }
```

**Client to server**

```json
{ "type": "ais.bbox", "bbox": [[25.0, 54.5], [27.5, 57.5]] }
```

Limits and behavior:

- Maximum WebSocket message size: `1 MiB`
- Maximum bbox area: `4000 deg2`
- Minimum movement before an AIS resubscribe: `0.5 deg`
- Per-client bbox cooldown: `2000 ms`
- Heartbeat: ping every `30 s`
- Browser reconnect: `1 s`, `2 s`, `4 s`, up to `30 s`
- Stale vessel eviction: after `10 min`
- Vessel broadcasts: at most once per second

---

## Environment Variables

| Variable | Default | Description |
|----------|---------|-------------|
| `BIND_HOST` | `0.0.0.0` | HTTP/WebSocket bind address |
| `PORT` | `3000` | Server port |
| `MARKET_REFRESH_MS` | `30000` | Market refresh interval |
| `NEWS_REFRESH_MS` | `60000` | News refresh interval |
| `NEWS_MAX_AGE_MS` | `259200000` | Maximum news age (3 days) |
| `AISSTREAM_API_KEY` | -- | AISStream key; AIS is disabled without it |
| `NEWS_RSS_FEEDS` | Default feed list | Comma-separated RSS feed URLs |

Some additional keys in `.env.example` are reserved for optional or legacy modules and are not used by the current live dashboard path.

---

## Project Structure

```text
hd/
├── server.mts                         HTTP server, WebSocket server, and data ingest loops
├── app/
│   ├── layout.tsx                     Fonts, theme bootstrap, and locale bootstrap
│   ├── page.tsx                       Main dashboard composition
│   ├── globals.css                    Theme tokens and base UI styles
│   └── api/
│       ├── health/route.ts
│       ├── news/route.ts
│       ├── prices/route.ts
│       └── vessels/route.ts
├── components/
│   ├── chart/VolatilityChart.tsx      Brent, gold, BTC, and DXY chart
│   ├── export/ExportButtons.tsx       Map and dashboard PNG export
│   ├── knowledge/KnowledgeSection.tsx Markdown knowledge gateway
│   ├── kpi/                           KPI cards and grid
│   ├── layout/                        Sidebar and status ticker
│   ├── map/                           Map, controls, layers, and styles
│   ├── market/MarketInsightDrawer.tsx
│   ├── media/MediaGallery.tsx
│   ├── news/                          News feed and critical-news modal
│   ├── providers/                     Live, query, and section-reveal providers
│   ├── risk/                          Risk card, risk signals, and scenario card
│   ├── theme/ThemeToggle.tsx
│   └── ui/                            Reusable UI primitives
├── hooks/
│   ├── usePrices.ts
│   ├── useVessels.ts
│   └── useNews.ts
├── lib/
│   ├── live-providers.ts              Market, news, and AIS data providers
│   ├── live-store.ts                  In-memory snapshot and WebSocket broadcast
│   ├── risk-engine.ts                 Composite risk calculation
│   ├── types.ts                       Shared types
│   ├── i18n.tsx                       Farsi/English translations and locale provider
│   ├── export-utils.ts                PNG export helpers
│   ├── utils.ts
│   └── __tests__/                     Node test suites
├── note/                              Knowledge Markdown and images
├── public/                            Static assets, map workers, and public notes
├── docs/                              Additional technical documentation
├── Dockerfile
├── docker-compose.yml
├── .env.example
└── package.json
```

---

## Internationalization and Security

- The default locale is Farsi with `dir="rtl"`. The language button switches to English/LTR and stores the choice in `localStorage`.
- Numeric and technical values use `dir="ltr"`.
- Fonts are Vazirmatn for the UI and IBM Plex Mono for technical values.
- The light/dark theme is applied through `data-theme` before first paint.
- API keys are read only server-side.
- External requests are time-bounded: 12 seconds for market providers and 10 seconds for RSS feeds.
- AIS input and provider responses are normalized and validated before entering application state.
- REST and WebSocket endpoints do not currently have authentication or public rate limiting. Add both before a public production deployment.

---

## Testing

The project includes tests built with Node's built-in test runner. Run the complete suite with:

```bash
npm test
```

Additional checks:

```bash
npx tsc --noEmit
npm run lint
npm run build
```

---

## Known Limitations

- Application state is stored on `globalThis`; it is not shared across multiple processes or instances.
- Public REST and WebSocket endpoints currently have no authentication or rate limiting.
- AISStream receiver coverage around the Strait of Hormuz may be limited, so the vessel layer can be empty.
- News event markers use illustrative positions inside the Strait area, not geocoded event coordinates.
- Market and news providers are external services and may be unavailable or rate-limited.

---

## Documentation

| File | Contents |
|------|----------|
| [docs/architecture.md](docs/architecture.md) | System architecture |
| [docs/features.md](docs/features.md) | Feature guide |
| [docs/api.md](docs/api.md) | REST API and WebSocket reference |
| [docs/risk-engine.md](docs/risk-engine.md) | Risk engine |
| [docs/deployment.md](docs/deployment.md) | Deployment guide |
| [docs/data-sources.md](docs/data-sources.md) | Data sources |

---

## Commands

```bash
npm run dev          # Development server (--env-file=.env.local)
npm run build        # Production build
npm start            # Production server (--env-file=.env.local)
npm run lint         # ESLint
npm test             # Node test runner
```

---

## License

Hormuz Dashboard is licensed under the **GNU General Public License v3.0 (GPL-3.0)**.

See the [LICENSE](LICENSE) file for details.
