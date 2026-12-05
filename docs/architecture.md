# Architecture

## Overview

Hormuz Dashboard is a Next.js application with a custom Node.js server (`server.mts`). The server owns data ingestion, risk calculation, in-memory state, REST endpoints, and the browser WebSocket endpoint.

## Main Components

| Component | Responsibility |
|-----------|----------------|
| `server.mts` | HTTP server, Next.js request handling, WebSocket upgrade, refresh loops, AIS ingest |
| `lib/live-store.ts` | In-memory `globalThis` snapshot store and WebSocket broadcast |
| `lib/live-providers.ts` | Market, news, and AIS provider fetch/normalization logic |
| `lib/risk-engine.ts` | Pure risk-score calculation |
| `lib/types.ts` | Shared TypeScript types |
| `app/api/*` | REST endpoints that read the in-memory snapshot |
| `components/providers/DashboardLiveProvider.tsx` | Browser WebSocket client and React snapshot state |
| `app/page.tsx` | Dashboard composition |

## Runtime Flow

```text
Server
  1. Initial market and news refreshes start early (store is already initialized).
  2. Market refresh fetches provider data, merges KPI updates, recalculates risk, and broadcasts.
  3. News refresh fetches GDELT/RSS concurrently, updates news/events, recalculates risk, and broadcasts.
  4. AIS ingest waits for a client bbox, connects upstream to AISStream, normalizes positions, and broadcasts vessel updates.
  5. /api/* endpoints return the current in-memory snapshot.

Browser
  6. DashboardLiveProvider connects to /ws/dashboard.
  7. Server sends a snapshot message on connect.
  8. Incremental messages update React state without page reload.
```

## Server Design

- **Custom WebSocket server:** `server.mts` implements RFC 6455 framing/handshake for browser clients.
- **Upstream AIS client:** the `ws` package is used only for the outbound AISStream connection.
- **In-memory store:** `lib/live-store.ts` stores the latest snapshot on `globalThis` so state survives Next.js dev hot reloads.
- **Refresh scheduling:** market and news refreshes run independently with in-flight guards to prevent overlapping runs.

## Data Delivery

- Initial browser state is delivered as a `snapshot` WebSocket message.
- Market updates are delivered as `price.update` messages.
- Vessel and event updates are delivered as `vessels.update` and `event.new`.
- News and risk updates are delivered as `news.new` and `risk.update`.
- REST endpoints expose the same snapshot for non-WebSocket consumers.

## Design Constraints

- API keys and upstream requests are server-side only.
- The live dashboard path does not inject generated mock market data.
- The browser WebSocket protocol is custom and intentionally small.
- The app uses a single-process in-memory store; it is not a distributed state system.
