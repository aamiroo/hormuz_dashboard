import { cacheGet, cacheSet } from "./redis";
import {
  generateMockKpis,
  generateMockVessels,
  generateMockPriceSeries,
  generateMockNews,
  generateMockEvents,
} from "./mock-data";
import type { DataEnvelope, KpiMetric, VesselCollection, PricePoint, NewsItem, RegionEvent } from "./types";

const DATA_MODE = process.env.DATA_MODE ?? "mock";

/**
 * Generic cache-aside helper:
 * 1. Try fresh cache
 * 2. On miss/expiry, call the live fetcher
 * 3. On live fetcher failure, fall back to the last-known-good cached value
 *    (kept under a separate "-lkg" key with a long TTL) and mark it stale
 * This is the core of the "graceful fallback when APIs fail" requirement.
 */
async function withCache<T>(
  key: string,
  ttlSeconds: number,
  liveFetcher: () => Promise<T>,
  mockFetcher: () => T
): Promise<DataEnvelope<T>> {
  const now = new Date().toISOString();

  if (DATA_MODE === "mock") {
    return { data: mockFetcher(), stale: false, source: "mock", fetchedAt: now };
  }

  let fresh: T | null = null;
  try {
    fresh = await cacheGet<T>(key);
  } catch {
    // Cache read failure — treat as cache miss, proceed to live fetch.
  }
  if (fresh !== null) {
    return { data: fresh, stale: false, source: "cache", fetchedAt: now };
  }

  try {
    const live = await liveFetcher();
    try { await cacheSet(key, live, ttlSeconds); } catch { /* non-critical */ }
    try { await cacheSet(`${key}:lkg`, live, ttlSeconds * 20); } catch { /* non-critical */ }
    return { data: live, stale: false, source: "live", fetchedAt: now };
  } catch (err) {
    let lastKnownGood: T | null = null;
    try { lastKnownGood = await cacheGet<T>(`${key}:lkg`); } catch { /* cache failure */ }
    if (lastKnownGood !== null) {
      return {
        data: lastKnownGood,
        stale: true,
        source: "cache",
        fetchedAt: now,
        error: err instanceof Error ? err.message : "unknown error",
      };
    }
    // Absolute last resort so the UI never crashes: mock data, clearly marked stale.
    return {
      data: mockFetcher(),
      stale: true,
      source: "mock",
      fetchedAt: now,
      error: err instanceof Error ? err.message : "unknown error",
    };
  }
}

export async function getKpis(): Promise<DataEnvelope<KpiMetric[]>> {
  return withCache(
    "kpis",
    60,
    async () => {
      // TODO: replace with real OilPriceAPI / LNG index calls, e.g.:
      // const res = await fetch(`${process.env.OILPRICE_API_BASE_URL}/prices/latest`, {
      //   headers: { Authorization: `Bearer ${process.env.OILPRICE_API_KEY}` },
      // });
      // if (!res.ok) throw new Error(`OilPriceAPI ${res.status}`);
      // return mapToKpis(await res.json());
      throw new Error("live provider not configured");
    },
    generateMockKpis
  );
}

export async function getVessels(): Promise<DataEnvelope<VesselCollection>> {
  return withCache(
    "vessels",
    20,
    async () => {
      // TODO: replace with aisstream.io WebSocket-fed snapshot, persisted
      // server-side by a small ingest worker, read here as a GeoJSON snapshot.
      throw new Error("live provider not configured");
    },
    () => generateMockVessels(140)
  );
}

export async function getPriceSeries(): Promise<DataEnvelope<PricePoint[]>> {
  return withCache(
    "price-series",
    120,
    async () => {
      throw new Error("live provider not configured");
    },
    () => generateMockPriceSeries(288)
  );
}

export async function getNews(): Promise<DataEnvelope<NewsItem[]>> {
  return withCache(
    "news",
    180,
    async () => {
      // TODO: fetch + parse process.env.NEWS_RSS_FEEDS (comma separated)
      throw new Error("live provider not configured");
    },
    generateMockNews
  );
}

export async function getEvents(): Promise<DataEnvelope<RegionEvent[]>> {
  return withCache(
    "events",
    120,
    async () => {
      throw new Error("live provider not configured");
    },
    generateMockEvents
  );
}
