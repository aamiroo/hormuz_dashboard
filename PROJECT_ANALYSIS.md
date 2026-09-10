# Hormuz Dashboard — Project Analysis

## What It Is
Real-time situational awareness dashboard for the **Strait of Hormuz** — monitors energy markets, shipping traffic, geopolitical news, and calculates a composite risk score. **Persian (Farsi) RTL interface**.

## Tech Stack
- **Framework:** Next.js 16 (App Router) + React 19 + TypeScript 5
- **Styling:** Tailwind CSS 4 (PostCSS)
- **Mapping:** MapLibre GL via `react-map-gl` with GeoJSON clustering
- **Charts:** Recharts (volatility chart)
- **State:** React Context (WebSocket live) + TanStack React Query (fetch hooks)
- **Server:** Custom `server.mts` with hand-rolled WebSocket server (no `ws` dependency)
- **Data sources:** Yahoo Finance (Brent, Gold, DXY), ExchangeRate-API (USD/IRR), AISStream.io (live ship positions), GDELT + Google News RSS (news)
- **Other:** Zod, clsx/tailwind-merge/CVA, Lucide icons, date-fns + date-fns-jalali, modern-screenshot (export), Upstash Redis (optional)

## Architecture

```
server.mts (custom HTTP + WebSocket)
  ├─ Ingests: AISStream WebSocket → vessel positions
  ├─ Ingests: Yahoo Finance → KPIs + price series
  ├─ Ingests: GDELT + RSS → news feed
  ├─ Calculates: risk-engine.ts → composite risk score
  ├─ Broadcasts: live-store.ts → WebSocket → browser
  └─ Serves: Next.js pages + /api/* routes

Browser
  ├─ DashboardLiveProvider (WebSocket → React state)
  ├─ QueryProvider (React Query for /api/* fetch)
  └─ page.tsx → KPI grid, map, chart, risk card, news, scenario lab
```

## Key Files

| File | Purpose |
|------|---------|
| `server.mts` | Custom HTTP server with hand-rolled WebSocket upgrade, data ingestion loops, snapshot broadcast |
| `lib/live-store.ts` | In-memory global store (singleton on `globalThis`), broadcasts messages to connected WS clients |
| `lib/live-providers.ts` | All data fetchers: Yahoo Finance, GDELT, RSS, AISStream normalization |
| `lib/risk-engine.ts` | Pure function: maps KPIs + vessel count + news → 0-100 risk score with 5 weighted contributors |
| `lib/types.ts` | All shared types: KpiMetric, VesselFeature, NewsItem, RiskSnapshot, DashboardSnapshot, etc. |
| `components/providers/DashboardLiveProvider.tsx` | Client-side WebSocket connection with exponential backoff reconnection |
| `components/map/HormuzMap.tsx` | MapLibre GL map with vessel clustering, type filters, event markers, vessel popups |
| `app/page.tsx` | Main dashboard: header, KPI grid, map, risk card, scenario lab, chart, news feed, media gallery |

## Data Flow
1. **Server** fetches market data (30s), news (60s), and AIS positions (real-time WebSocket from AISStream)
2. Each update runs through `risk-engine.ts` → produces a `RiskSnapshot`
3. Changes broadcast as typed WebSocket messages (`price.update`, `vessels.update`, `news.new`, `risk.update`, `status.update`)
4. **Browser** `DashboardLiveProvider` receives messages, updates React state → all components re-render
5. `/api/*` routes serve the same in-memory snapshot as JSON (for non-WS consumers)

## Risk Engine
5 weighted factors, each capped, summed and scaled by 0.95:
- **News urgency** (max 25): critical × 9 + high × 3
- **Shipping density** (max 25): `(vessel_count - 20) / 5`
- **Oil price movement** (max 20): `|brent_changePct| × 3`
- **DXY signal** (max 10): `|dxy_changePct| × 2`
- **Geopolitical/security news** (max 20): `security_count × 1.5`

Levels: LOW ≤20, MODERATE ≤40, ELEVATED ≤60, HIGH ≤80, CRITICAL >80

## Notable Design Decisions
- **No WS library** — hand-rolled WebSocket framing in `server.mts` (frame encoding, masking, ping/pong)
- **Global store on `globalThis`** — survives Next.js hot reloads during dev
- **Scenario Lab** — client-side what-if sliders (oil shock + shipping shock) that adjust risk score without server round-trip
- **AISStream.io** — real-time WebSocket vessel positions, no polling
- **RTL-first** — `<html lang="fa" dir="rtl">`, all UI text in Farsi

## Potential Issues / Observations
1. **No `ws` dependency** — the hand-rolled WebSocket server works but skips compression, ping/pong heartbeats, and fragmented message handling
2. **`globalThis` store** — fragile across clustered/PM2 deployments; fine for single-process
3. **AISStream globalThis.WebSocket** — Node 22+ has native WebSocket; older Node needs a polyfill
4. **No auth** — API endpoints and WS are unprotected
5. **News classifier** — regex-based keyword matching in both Farsi and English; may misclassify
6. **Mock data** (`lib/mock-data.ts`) — generated but never imported by server routes (dead code unless used by client-side fallbacks)
7. **`lib/redis.ts`** and **`lib/fetchers.ts`** — exist but appear unused by the active code paths (potential dead code or legacy)