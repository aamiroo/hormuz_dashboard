# Data Sources

## Market Data

Market refreshes are coordinated by `fetchMarketData()` in `lib/live-providers.ts`.

| KPI | Source | Notes |
|-----|--------|-------|
| Brent crude (`brent`) | Yahoo Finance (`BZ=F`) | 5-day chart/quote data |
| World gold (`gold`) | Yahoo Finance (`GC=F`) | 5-day chart/quote data |
| Dollar index (`dxy`) | Yahoo Finance (`DX-Y.NYB`) | 5-day chart/quote data |
| 18K gold (`gold_18k`) | estjt.ir | Tries JSON endpoint, falls back to HTML parsing; Persian/Arabic digits normalized |
| USDT/IRT (`usdt_irt`) | Nobitex | Tries orderbook endpoint, falls back to market stats endpoint; values converted from Rial to Toman |
| Bitcoin (`btc`) | CoinGecko | Current price fetched separately from 30-day history |
| Vessel traffic (`hormuz_traffic`) | AIS vessel count | Derived from current in-memory vessel collection |

### Market Behavior

- Independent providers run concurrently.
- Partial KPI updates can be broadcast as data becomes available.
- A failed provider does not remove previously valid data from another provider.
- Nobitex and estjt.ir have fallback request paths.
- CoinGecko history is optional; BTC price can still be published if history fails.

### Optional Provider Code

`lib/live-providers.ts` also contains optional USD/IRR and Tindex helper code (`fetchUsdIrr`, `fetchTindexGold18k`) that is not part of the current `fetchMarketData()` KPI refresh path. Environment variables for those helpers are documented in `.env.example`.

## News

News is fetched by `fetchNews()` in `lib/live-providers.ts`.

| Source | Type | Notes |
|--------|------|-------|
| GDELT | API | Query-based news search |
| IRNA / Mehr / ISNA | RSS | Persian sources |
| Google News RSS | RSS | English search feeds |

### News Behavior

- GDELT and RSS feeds are fetched concurrently.
- Per-source failures are isolated.
- RSS requests have a 10-second timeout.
- Items are normalized, validated, deduplicated by URL, filtered by max age, sorted newest-first, and capped at 40 items.
- Event markers are derived from high/critical news in relevant categories.

## AIS Vessels

- Upstream source: AISStream WebSocket (`wss://stream.aisstream.io/v0/stream`).
- The browser does not connect to AISStream directly.
- The server subscribes only after receiving a valid client `ais.bbox`.
- Position reports are normalized into `VesselFeature` records.
- Stale vessels are evicted after 10 minutes.

## Risk Inputs

The risk engine consumes current KPIs, vessel count, and news items. See [risk-engine.md](risk-engine.md).
