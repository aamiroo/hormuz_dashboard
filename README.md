<div align="center">

<img src="public/hormuz-header.jpeg" alt="Hormuz Command banner" width="100%" />

# HORMUZ COMMAND

### Real-Time Operational Dashboard for the Strait of Hormuz

A bilingual (Farsi/English) situational dashboard that combines market signals, AIS vessel activity, curated news, and a transparent risk model into one live view.

[![Next.js](https://img.shields.io/badge/Next.js-16.2-black?logo=next.js)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-19.2-61dafb?logo=react&logoColor=000)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.7-3178c6?logo=typescript&logoColor=fff)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4.3-06b6d4?logo=tailwindcss&logoColor=fff)](https://tailwindcss.com/)
[![MapLibre GL](https://img.shields.io/badge/MapLibre_GL-6.3-315c72)](https://maplibre.org/)
[![Node.js](https://img.shields.io/badge/Node.js-22.7%2B-339933?logo=node.js&logoColor=fff)](https://nodejs.org/)
[![License](https://img.shields.io/badge/License-GPL--3.0-blue)](LICENSE)

</div>

---

## Table of Contents

- [Overview](#overview)
- [Key Capabilities](#key-capabilities)
- [How It Works](#how-it-works)
- [Architecture](#architecture)
- [Technology Stack](#technology-stack)
- [Project Structure](#project-structure)
- [Getting Started](#getting-started)
  - [Prerequisites](#prerequisites)
  - [Local Setup](#local-setup)
  - [Run with Docker](#run-with-docker)
- [Configuration](#configuration)
- [API and WebSocket](#api-and-websocket)
- [Risk Model](#risk-model)
- [Data Sources and Live Behavior](#data-sources-and-live-behavior)
- [UI, Localization, and Accessibility Notes](#ui-localization-and-accessibility-notes)
- [Development and Quality Checks](#development-and-quality-checks)
- [Troubleshooting](#troubleshooting)
- [Known Limitations](#known-limitations)
- [Documentation](#documentation)
- [License](#license)

## Overview

**Hormuz Command** (`hormuz-dashboard`) is a Next.js-based operational dashboard focused on the Strait of Hormuz. It aggregates market data, live vessel positions, and regional news on the server, computes a composite risk snapshot, and pushes updates to the browser over a single WebSocket connection.

The project is designed as a practical monitoring surface rather than a static report:

- **For operators and analysts:** a single view of market movement, shipping activity, and relevant headlines.
- **For developers:** a clear server/client split, typed shared models, and a small set of documented REST/WebSocket interfaces.
- **For contributors:** a codebase that keeps data normalization, risk calculation, and presentation concerns separated.

### What this repository contains

- A custom Node.js server (`server.mts`) that serves the Next.js app, hosts the dashboard WebSocket endpoint, and runs market/news/AIS ingest loops.
- A React 19 dashboard UI with map, KPI cards, charts, news feed, risk panels, knowledge modal, export actions, and theme/locale controls.
- Shared domain types, live providers, an in-memory live store, and a pure risk-scoring module.
- Docker packaging and supplementary technical documentation in [`docs/`](docs/).

> [!NOTE]
> The dashboard is a monitoring and visualization tool. The risk score and derived event markers are decision-support signals based on available inputs; they are not forecasts, advisories, or geocoded incident confirmations.

## Key Capabilities

| Area | What it does | Implementation notes |
|---|---|---|
| **Live market KPIs** | Tracks Brent crude, world gold, 18K gold (Iran), Bitcoin, USDT/IRT, DXY, and Hormuz traffic count. | Server-side polling with partial broadcast/merge behavior (`server.mts`, `lib/live-providers.ts`). |
| **Interactive maritime map** | Renders vessels, event markers, and selectable layers on a MapLibre map. | `components/map/*`, `react-map-gl/maplibre`, MapLibre worker scripts served by `server.mts`. |
| **Viewport-aware AIS ingest** | Subscribes to AISStream only after the client sends a viewport bounding box. | Browser sends `ais.bbox`; server validates/rate-limits bbox updates and reconnects upstream as needed. |
| **Market insight drawer** | Opens per-indicator detail with historical chart ranges (1H/1D/1W), risk impact, and a local price alert. | Client-side UI state; alert value is stored in `localStorage`. |
| **News intelligence** | Fetches GDELT + RSS feeds (including Persian sources), classifies items, and surfaces critical items. | News refresh loop; critical items can be reviewed in a dedicated modal. |
| **Risk engine** | Computes a bounded 0–100 composite score and level from five transparent factors. | Pure calculation in `lib/risk-engine.ts`; history retained in memory (max 200 points). |
| **Knowledge gateway** | Provides a bilingual Markdown briefing about the Strait of Hormuz and Persian Gulf. | Content is loaded from `public/note/*.md` and rendered in a modal (`components/knowledge/KnowledgeSection.tsx`). |
| **Bilingual UI** | Defaults to Farsi/RTL and supports English/LTR switching. | Locale bootstrap in `app/layout.tsx`; translations/provider in `lib/i18n.tsx`. |
| **Theme support** | Supports dark/light mode with system preference fallback and persisted choice. | Early theme bootstrap in `app/layout.tsx`; toggle in `components/theme/ThemeToggle.tsx`. |
| **Export** | Exports the map canvas or the full dashboard as a PNG with watermark/date. | `lib/export-utils.ts` uses `modern-screenshot` for full-dashboard capture. |
| **Operational status** | Exposes service health and last-update state in UI and via `/api/health`. | Status covers market, AIS, news, risk, and WebSocket connectivity. |

## How It Works

At runtime, the server keeps an in-memory dashboard snapshot and updates it from independent data loops.

```text
External providers / streams
  ├─ Yahoo Finance / estjt.ir / Nobitex / CoinGecko  ──▶ market KPIs + price series
  ├─ GDELT + RSS feeds                               ──▶ news items + derived map events
  └─ AISStream (WebSocket, server-side)              ──▶ vessel features
                          │
                          ▼
                   server.mts (Node.js)
                          │
                          ├─ normalize / validate / merge
                          ├─ calculateRisk()  (lib/risk-engine.ts)
                          └─ update global live store (lib/live-store.ts)
                                      │
                    ┌─────────────────┴─────────────────┐
                    ▼                                   ▼
          WebSocket /ws/dashboard                 REST /api/*
          snapshot + typed updates                health/prices/vessels/news
                    │                                   │
                    └──────────────┬────────────────────┘
                                   ▼
                    DashboardLiveProvider (React client)
                                   ▼
                        Dashboard UI (map, KPIs,
                        charts, news, risk, exports)
```

### Runtime flow

1. `server.mts` starts the market and news refresh loops, prepares Next.js, and starts the HTTP server.
2. The browser loads the dashboard and opens a WebSocket connection to `/ws/dashboard`.
3. The server sends an initial `snapshot` message.
4. When the map viewport is ready/changes meaningfully, the client sends `ais.bbox`; the server subscribes/reconnects to AISStream for that bbox.
5. Market/news/AIS updates refresh the in-memory snapshot, recalculate risk, and broadcast typed update messages.
6. REST endpoints return the same in-memory snapshot for health checks and simple integrations.

## Architecture

### Server-side responsibilities

- **HTTP + Next.js hosting:** `server.mts` handles requests via Next's request handler and serves specific API/worker paths.
- **WebSocket transport:** a custom RFC 6455 implementation handles dashboard client connections at `/ws/dashboard` (ping/pong, frame parsing, message validation).
- **AIS upstream client:** the `ws` package is used as the upstream client to `wss://stream.aisstream.io/v0/stream`.
- **Ingest loops:** market and news refreshes run on intervals (`MARKET_REFRESH_MS`, `NEWS_REFRESH_MS`) with retry/backoff behavior.
- **State & broadcast:** `lib/live-store.ts` stores the current `DashboardSnapshot` on `globalThis` and broadcasts updates to connected clients.

### Client-side responsibilities

- **Live state:** `components/providers/DashboardLiveProvider.tsx` consumes WebSocket messages and exposes snapshot/connection state.
- **Composition:** `app/page.tsx` assembles the dashboard sections (header, KPIs, map, risk, chart, media, news, knowledge).
- **Data hooks:** `hooks/usePrices.ts`, `hooks/useVessels.ts`, and `hooks/useNews.ts` provide REST-backed hooks (React Query) where needed.
- **Presentation:** components render the current snapshot; the UI does not connect directly to third-party data providers.

### Design decisions visible in code

- **No direct browser-to-AIS provider connection:** the AIS key remains server-side.
- **Viewport-driven AIS subscription:** avoids subscribing before the map has a relevant bbox.
- **No generated vessel injection:** when AIS is unavailable or has no coverage, the vessel layer remains empty.
- **In-memory snapshot:** simple and fast for a single instance; not a shared multi-process store.

## Technology Stack

| Layer | Technology | Role |
|---|---|---|
| Runtime | Node.js 22.7+ (local), Node 26 Alpine (Docker image) | Runs the custom server with TypeScript stripping/transform flags as configured in scripts. |
| Framework | Next.js 16 (App Router) | UI routing/rendering and API route handlers. |
| UI | React 19, Tailwind CSS 4 | Component model and styling. |
| Language | TypeScript | Shared types across server and client. |
| Map | MapLibre GL, react-map-gl | Maritime map rendering and interaction. |
| Charts | Recharts | Market and risk visualizations. |
| Data fetching/state | @tanstack/react-query | REST query hooks/caching on the client. |
| Utilities | date-fns, date-fns-jalali, lucide-react | Date formatting/localization and icon support used in the UI. |
| Real-time | `ws` (upstream) + custom WebSocket server (downstream) | AIS ingest and browser live updates. |
| Export | modern-screenshot | Dashboard PNG export. |
| Optional cache | @upstash/redis | Optional Redis-backed cache helper (`lib/redis.ts`) with in-memory fallback. |

## Project Structure

```text
.
├── app/                        # Next.js App Router (layout, page, global styles, API routes)
│   ├── api/health/route.ts     # Health endpoint
│   ├── api/prices/route.ts     # KPI + price series endpoint
│   ├── api/vessels/route.ts    # Vessel collection + events endpoint
│   ├── api/news/route.ts       # News endpoint
│   ├── layout.tsx              # Fonts, metadata, theme/locale bootstrap
│   └── page.tsx                # Main dashboard composition
├── components/                 # UI components (map, kpi, chart, news, risk, providers, etc.)
├── hooks/                      # React Query hooks for prices/vessels/news
├── lib/                        # Shared domain logic and utilities
│   ├── live-providers.ts       # External market/news/AIS normalization and fetch logic
│   ├── live-store.ts           # In-memory snapshot store + WebSocket broadcast
│   ├── risk-engine.ts          # Pure risk score calculation
│   ├── redis.ts                # Optional Upstash Redis / in-memory cache helper
│   ├── types.ts                # Shared TypeScript types
│   ├── i18n.tsx                # Locale provider and translations
│   ├── export-utils.ts         # PNG export/watermark helpers
│   └── __tests__/              # Node test-runner test suites (*.test.ts)
├── docs/                       # Supplementary technical documentation
├── note/                       # Source knowledge markdown/images
├── public/                     # Static assets, served note files, MapLibre worker files
├── server.mts                  # Custom HTTP/WebSocket server and ingest orchestration
├── Dockerfile                  # Multi-stage production container build
├── docker-compose.yml          # Local/container runtime configuration
├── .env.example                # Environment variable template
└── package.json                # Scripts and dependencies
```

## Getting Started

### Prerequisites

- **Node.js** compatible with the local scripts (the `dev`/`start` scripts use `--experimental-strip-types` and `--env-file=.env.local`; Node 22.7+ is a safe baseline). The repository does not declare a `package.json` `engines` field.
- **npm** (compatible with your Node installation).
- **AISStream API key** (optional, but required for live vessel ingest).
- **Docker / Docker Compose** (optional, for containerized runs).

### Local Setup

1. **Install dependencies**

   ```bash
   npm install
   ```

2. **Create local environment file**

   ```bash
   cp .env.example .env.local
   ```

   The `dev` and `start` scripts load `.env.local` via `--env-file=.env.local`. Create the file even if you only use defaults.

3. **Configure the values you need**

   At minimum, set `AISSTREAM_API_KEY` if you want live AIS vessel data:

   ```env
   AISSTREAM_API_KEY=your_aisstream_key_here
   ```

4. **Start the development server**

   ```bash
   npm run dev
   ```

5. **Open the app**

   - Dashboard: [http://localhost:3000](http://localhost:3000)
   - WebSocket endpoint: `ws://localhost:3000/ws/dashboard`
   - Health check: [http://localhost:3000/api/health](http://localhost:3000/api/health)

### Production run (Node.js)

```bash
npm run build
npm start
```

`npm start` runs the same custom server (`server.mts`) in production mode and also expects `.env.local`.

### Run with Docker

#### Docker Compose

```bash
docker compose up --build
```

Notes:

- The Compose file publishes `${HOST_PORT:-3000}:3000`.
- It reads `.env.local` if present (`required: false`).
- It sets `NODE_ENV=production`, `BIND_HOST=0.0.0.0`, `PORT=3000`, and `DATA_MODE=live` in the service environment.
- A container health check queries `/api/health`.

#### Docker CLI

```bash
docker build -t hormuz-dashboard .
docker run --rm -p 3000:3000 --env-file .env.local hormuz-dashboard
```

The container image is built from `node:26-alpine`, runs as a non-root user, and starts with:

```bash
node --experimental-strip-types server.mts
```

## Configuration

Configuration is read from environment variables. See [`.env.example`](.env.example) for the baseline template.

### Core server settings

| Variable | Default | Description |
|---|---:|---|
| `BIND_HOST` | `0.0.0.0` | Address the HTTP/WebSocket server binds to. |
| `PORT` | `3000` | HTTP/WebSocket server port. |
| `MARKET_REFRESH_MS` | `30000` | Market refresh interval (milliseconds). |
| `NEWS_REFRESH_MS` | `60000` | News refresh interval (milliseconds). |
| `NEWS_MAX_AGE_MS` | `259200000` | Maximum news item age (3 days, milliseconds). |
| `AISSTREAM_API_KEY` | empty | Server-side AISStream API key. If empty, AIS ingest is disabled. |
| `NEWS_RSS_FEEDS` | built-in list | Comma-separated RSS feed URLs. When empty, the built-in default feed list is used. |

### Optional integrations

| Variable | Default | Description |
|---|---:|---|
| `UPSTASH_REDIS_REST_URL` | empty | Optional Upstash Redis REST URL. If Redis is not configured, the cache helper falls back to in-memory storage. |
| `UPSTASH_REDIS_REST_TOKEN` | empty | Optional Upstash Redis REST token. |
| `TENDIX_API_TOKEN` | empty | Optional token for Tindex-based Iranian market provider code paths. |
| `USD_IRR_API_URL` | empty | Optional custom USD/IRR provider URL used by provider fallback logic. |
| `ALANCHAND_API_URL` | empty | Optional Alanchand API URL used by USD/IRR fallback logic. |

> [!IMPORTANT]
> Keep secrets (such as `AISSTREAM_API_KEY` and tokens) in `.env.local` or your deployment secret manager. Do not commit real credentials.

## API and WebSocket

The dashboard uses WebSocket for live updates and REST endpoints for health/integration/snapshot access.

### REST endpoints

| Method | Path | Description | Response shape (summary) |
|---|---|---|---|
| `GET` | `/api/health` | Service health summary. Returns `200` when at least one core service is live, otherwise `503`. | `{ ok, health, services, updatedAt }` where `services` is the current `SystemStatus` (`market`, `ais`, `news`, `websocket`, `risk`, `updatedAt`). |
| `GET` | `/api/prices` | Current KPI metrics and price series. | `{ kpis: DataEnvelope<KpiMetric[]>, series: DataEnvelope<PricePoint[]> }` |
| `GET` | `/api/vessels` | Current vessel collection and derived map events. | `{ vessels: DataEnvelope<VesselCollection>, events: DataEnvelope<RegionEvent[]> }` |
| `GET` | `/api/news` | Current news items. | `DataEnvelope<NewsItem[]>` |

> [!NOTE]
> The custom server (`server.mts`) serves these `/api/*` paths directly from the in-memory snapshot. Equivalent Next.js route handlers also exist under `app/api/` for the same data.

`DataEnvelope<T>` fields:

```ts
{
  data: T;
  stale: boolean;
  source: "live" | "cache" | "mock";
  fetchedAt: string;
  error?: string;
}
```

### WebSocket endpoint

- **URL:** `ws://<host>:<port>/ws/dashboard`
- **Initial message:** server sends a full `snapshot`
- **Subsequent messages:** typed incremental updates

#### Server → client messages

```json
{ "type": "snapshot",       "data": { "...DashboardSnapshot..." } }
{ "type": "price.update",   "data": { "kpis": [], "priceSeries": [] } }
{ "type": "vessels.update", "data": { "type": "FeatureCollection", "features": [], "meta": {} } }
{ "type": "event.new",      "data": [] }
{ "type": "news.new",       "data": [] }
{ "type": "risk.update",    "data": { "risk": {}, "history": [] } }
{ "type": "status.update",  "data": { "market": "LIVE", "ais": "OFFLINE", "news": "LIVE", "websocket": "CONNECTED", "risk": "LIVE" } }
```

#### Client → server message

```json
{ "type": "ais.bbox", "bbox": [[25.0, 54.5], [27.5, 57.5]] }
```

`bbox` format is `[[south, west], [north, east]]`.

### Transport/ingest safeguards (implemented)

- Maximum WebSocket client message size: **1 MiB**.
- Bbox validation: finite numbers, lat/lon bounds, south < north, west < east.
- Maximum bbox area: **4000 square degrees**.
- Bbox change threshold: **0.5°** minimum movement before reconnect/resubscribe.
- Per-client bbox cooldown: **2000 ms**.
- Server heartbeat: WebSocket ping every **30 s**.
- Stale vessel eviction: after **10 minutes** without updates.
- Vessel broadcast throttle: at most once per **1 second**.

For detailed message and behavior reference, see [`docs/api.md`](docs/api.md).

## Risk Model

The risk score is calculated in [`lib/risk-engine.ts`](lib/risk-engine.ts) as a transparent, bounded composite score.

| Factor | Cap | Formula |
|---|---:|---|
| News urgency | 25 | `critical * 9 + high * 3` |
| Shipping density | 25 | `round(max(0, vessels - 20) / 5)` |
| Brent movement | 20 | `round(abs(brent.changePct) * 3)` |
| DXY signal | 10 | `round(abs(dxy.changePct) * 2)` |
| Security/geopolitics news count | 20 | `round(securityCount * 1.5)` |

```text
rawScore = (newsUrgency + shippingDensity + brentMove + dxySignal + geopolitics) * 0.95
score    = clamp(round(rawScore), 0, 100)
```

| Level | Score range |
|---|---|
| `LOW` | <= 20 |
| `MODERATE` | <= 40 |
| `ELEVATED` | <= 60 |
| `HIGH` | <= 80 |
| `CRITICAL` | > 80 |

The score is intended to summarize visible signal pressure from available inputs. It should be interpreted alongside the underlying KPIs, vessel state, and news feed.

## Data Sources and Live Behavior

| Data | Source(s) | Notes |
|---|---|---|
| Brent crude | Yahoo Finance (`BZ=F`) | Polled on market refresh interval; retries/backoff on transient failures. |
| World gold | Yahoo Finance (`GC=F`) | Polled on market refresh interval. |
| Dollar index (DXY) | Yahoo Finance (`DX-Y.NYB`) | Polled on market refresh interval. |
| 18K gold (Iran) | estjt.ir | Uses site JSON endpoint with HTML fallback (see `lib/live-providers.ts`). |
| USDT/IRT | Nobitex | Uses orderbook endpoint with market-stats fallback. |
| Bitcoin | CoinGecko | Current price / history used by market provider logic. |
| Vessel traffic | AISStream | Live AIS positions are ingested server-side after viewport bbox subscription. |
| News | GDELT + RSS feeds | Default feeds include IRNA, Mehr, ISNA, and Google News queries (configurable via `NEWS_RSS_FEEDS`). |
| Map events | Derived from news | High/critical news in relevant categories are converted to map markers with illustrative coordinates in the Strait area. |

### Important behavior notes

- **No mock vessel injection:** the live server path does not seed fake vessels into the snapshot.
- **AIS coverage depends on provider/view:** if no AIS key is configured or no receiver coverage exists for the selected bbox, the vessel layer may be empty.
- **External dependencies can degrade:** market/news providers are third-party services; status can become `DEGRADED`/`OFFLINE` when fetches fail.
- **Event marker positions are illustrative:** they indicate relevant news pressure, not precise geocoded incident coordinates.

## UI, Localization, and Accessibility Notes

- **Default locale:** Farsi (`fa`) with RTL layout.
- **Language switch:** users can switch to English (`en`, LTR); selection is persisted in `localStorage`.
- **Theme:** dark/light mode is bootstrapped before first paint to reduce theme flash; user choice is persisted.
- **Fonts:** Vazirmatn (UI) and IBM Plex Mono (technical/monospace values).
- **Knowledge content:** the in-app knowledge modal loads Markdown from `/note/tange*.md` and `/note/khalig*.md` (served from `public/note/`).
- **Visual assets:** `public/hormuz-header.jpeg` is used by the application header; no UI screenshots are embedded in this README to avoid stale or fabricated captures.

## Development and Quality Checks

### Available scripts

```bash
npm run dev      # Start custom dev server (loads .env.local)
npm run build    # Build Next.js
npm start        # Start custom production server (loads .env.local)
npm run lint     # Run ESLint
npm test         # Run Node test runner on lib/__tests__/*.test.ts
```

### Tests

The repository includes Node built-in test-runner suites under `lib/__tests__/`.

```bash
npm test
```

The test script uses:

```bash
node --experimental-strip-types --experimental-transform-types --test lib/__tests__/*.test.ts
```

### Recommended pre-change checks

```bash
npm run lint
npx tsc --noEmit
npm test
npm run build
```

> [!TIP]
> If you run checks in a restricted environment, Next.js/ESLint/TypeScript may require local binaries installed via `npm install`.

## Troubleshooting

| Symptom | Likely cause | What to check |
|---|---|---|
| `npm run dev` / `npm start` fails immediately | Missing `.env.local` (scripts use `--env-file=.env.local`) | Run `cp .env.example .env.local` and retry. |
| Vessel map is empty | No `AISSTREAM_API_KEY`, no AIS coverage for current bbox, or AIS upstream issue | Check server logs for `[AIS-PIPELINE]` messages; verify key; pan/zoom to trigger a new bbox subscription. |
| WebSocket keeps reconnecting | Server not reachable, proxy misconfiguration, or server restart | Confirm app is running on the expected port and that `/ws/dashboard` is reachable. |
| `/api/health` returns `503` | All monitored services are currently offline | Inspect `services` fields in the response and server logs for market/news/AIS errors. |
| Market/news data looks stale | Upstream provider failure/rate limit/network issue | Check server logs (`[REFRESH]`, provider errors), and confirm outbound network access. |
| Docker container starts but app is unavailable | Port mapping/env mismatch | Verify `HOST_PORT` mapping and container logs; confirm health check endpoint `/api/health`. |
| Map worker errors in browser console | Worker script loading issue | Ensure `server.mts` is serving `/maplibre-gl-worker.mjs` and `/maplibre-gl-shared.mjs` (custom server path). |

## Known Limitations

- **Single-instance in-memory state:** the live snapshot is stored on `globalThis`; it is not shared across multiple processes or instances.
- **No built-in public auth/rate limiting:** REST and WebSocket endpoints do not implement authentication or public rate limiting. Add protective controls before public deployment.
- **AIS coverage is external:** AISStream receiver coverage can be sparse in the target region; empty vessel results can be a provider coverage limitation.
- **Illustrative event geolocation:** news-derived markers are placed within Strait bounds for visualization, not at confirmed incident coordinates.
- **Third-party data volatility:** market/news providers may change, rate-limit, or fail intermittently.
- **Inert/legacy env in compose:** `docker-compose.yml` sets `DATA_MODE=live`, but application code does not currently read `DATA_MODE`; treat `.env.example` and code usage as the source of truth.

## Documentation

Additional technical documentation is available in [`docs/`](docs/):

- [`docs/README.md`](docs/README.md) — documentation index
- [`docs/architecture.md`](docs/architecture.md) — architecture and runtime flow
- [`docs/features.md`](docs/features.md) — feature behavior
- [`docs/api.md`](docs/api.md) — REST/WebSocket reference
- [`docs/risk-engine.md`](docs/risk-engine.md) — risk model details
- [`docs/data-sources.md`](docs/data-sources.md) — provider details
- [`docs/deployment.md`](docs/deployment.md) — deployment guide

## License

This project is licensed under the **GNU General Public License v3.0 (GPL-3.0)**. See [`LICENSE`](LICENSE) for the full license text.
