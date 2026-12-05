import { describe, it, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import { fetchMarketData } from "../live-providers.ts";

type FetchFn = typeof globalThis.fetch;
let mockFetch: ((...a: Parameters<FetchFn>) => Promise<Response>) | null = null;
const originalFetch = globalThis.fetch;

function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), { status, headers: { "Content-Type": "application/json" } });
}

function deferred<T>() {
  let resolve!: (v: T) => void;
  let reject!: (e: unknown) => void;
  const promise = new Promise<T>((res, rej) => { resolve = res; reject = rej; });
  return { promise, resolve, reject };
}

beforeEach(() => {
  globalThis.fetch = ((...args: Parameters<FetchFn>): Promise<Response> => {
    return mockFetch?.(...args) ?? Promise.reject(new Error("No mock configured"));
  }) as FetchFn;
});

afterEach(() => {
  globalThis.fetch = originalFetch;
  mockFetch = null;
});

function yahoo(symbol: string, price: number) {
  return json({
    chart: { result: [{ meta: { regularMarketPrice: price, previousClose: price - 1 }, timestamp: [1, 2], indicators: { quote: [{ close: [price - 1, price] }] } }] },
  });
}

describe("fetchMarketData progressive delivery", () => {
  it("emits fast KPIs before slow provider resolves and merges partial updates", async () => {
    const estjtGate = deferred<Response>();
    const seen: string[][] = [];

    mockFetch = (input) => {
      const url = String(input);
      if (url.includes("finance.yahoo.com") && url.includes("BZ%3DF")) return Promise.resolve(yahoo("BZ=F", 90));
      if (url.includes("finance.yahoo.com") && url.includes("GC%3DF")) return Promise.resolve(yahoo("GC=F", 3000));
      if (url.includes("finance.yahoo.com") && url.includes("DX-Y.NYB")) return Promise.resolve(yahoo("DX-Y.NYB", 100));
      if (url.includes("nobitex.ir/v3/orderbook/USDTIRT")) return Promise.resolve(json({ status: "ok", asks: [[11000000, 1]], bids: [[10900000, 1]], lastTradePrice: 10950000 }));
      if (url.includes("estjt.ir")) return estjtGate.promise;
      if (url.includes("coingecko.com/api/v3/simple/price")) return Promise.resolve(json({ bitcoin: { usd: 70000, usd_24h_change: 1.2 } }));
      if (url.includes("coingecko.com/api/v3/coins/bitcoin/market_chart")) return Promise.resolve(json({ prices: [[1, 69000], [2, 70000]] }));
      return Promise.reject(new Error(`Unexpected URL: ${url}`));
    };

    const finalPromise = fetchMarketData(0, (partial) => {
      seen.push(partial.kpis.map((k) => k.id));
    });

    // Let fast providers settle.
    await new Promise((r) => setTimeout(r, 30));
    assert.ok(seen.length >= 1, "expected at least one partial broadcast");
    assert.ok(seen.some((ids) => ids.includes("brent")), "fast Brent KPI should be delivered early");
    assert.ok(seen.some((ids) => ids.includes("usdt_irt")), "Nobitex KPI should be delivered early");
    assert.ok(!seen[0]!.includes("gold_18k"), "slow estjt KPI should not block first partial");

    estjtGate.resolve(json({ success: true, data: { IRG18: { value: 26481000 } } }));
    const final = await finalPromise;

    assert.ok(final.kpis.some((k) => k.id === "gold_18k"));
    assert.ok(seen.at(-1)!.includes("gold_18k"));
    // Previous fast KPIs preserved in final/partials.
    assert.ok(final.kpis.some((k) => k.id === "brent"));
    assert.ok(final.kpis.some((k) => k.id === "usdt_irt"));
  });

  it("publishes BTC price when history fails and keeps sparkline empty", async () => {
    mockFetch = (input) => {
      const url = String(input);
      if (url.includes("finance.yahoo.com") && url.includes("BZ%3DF")) return Promise.resolve(yahoo("BZ=F", 90));
      if (url.includes("finance.yahoo.com") && url.includes("GC%3DF")) return Promise.resolve(yahoo("GC=F", 3000));
      if (url.includes("finance.yahoo.com") && url.includes("DX-Y.NYB")) return Promise.resolve(yahoo("DX-Y.NYB", 100));
      if (url.includes("nobitex.ir/v3/orderbook/USDTIRT")) return Promise.resolve(json({ status: "ok", asks: [[11000000, 1]], bids: [[10900000, 1]], lastTradePrice: 10950000 }));
      if (url.includes("estjt.ir")) return Promise.resolve(json({ success: true, data: { IRG18: { value: 26481000 } } }));
      if (url.includes("coingecko.com/api/v3/simple/price")) return Promise.resolve(json({ bitcoin: { usd: 70500, usd_24h_change: -2.5 } }));
      if (url.includes("coingecko.com/api/v3/coins/bitcoin/market_chart")) return Promise.resolve(new Response("rate limited", { status: 429 }));
      return Promise.reject(new Error(`Unexpected URL: ${url}`));
    };

    const result = await fetchMarketData(0);
    const btc = result.kpis.find((k) => k.id === "btc");
    assert.ok(btc, "BTC KPI should exist when price succeeds");
    assert.equal(btc.value, 70500);
    assert.equal(btc.changePct, -2.5);
    assert.deepEqual(btc.sparkline, []);
  });

  it("emits BTC price first then updates sparkline when history arrives later", async () => {
    const historyGate = deferred<Response>();
    const btcSnapshots: Array<{ value: number; sparklineLen: number }> = [];

    mockFetch = (input) => {
      const url = String(input);
      if (url.includes("finance.yahoo.com") && url.includes("BZ%3DF")) return Promise.resolve(yahoo("BZ=F", 90));
      if (url.includes("finance.yahoo.com") && url.includes("GC%3DF")) return Promise.resolve(yahoo("GC=F", 3000));
      if (url.includes("finance.yahoo.com") && url.includes("DX-Y.NYB")) return Promise.resolve(yahoo("DX-Y.NYB", 100));
      if (url.includes("nobitex.ir/v3/orderbook/USDTIRT")) return Promise.resolve(json({ status: "ok", asks: [[11000000, 1]], bids: [[10900000, 1]], lastTradePrice: 10950000 }));
      if (url.includes("estjt.ir")) return Promise.resolve(json({ success: true, data: { IRG18: { value: 26481000 } } }));
      if (url.includes("coingecko.com/api/v3/simple/price")) return Promise.resolve(json({ bitcoin: { usd: 71000, usd_24h_change: 0.5 } }));
      if (url.includes("coingecko.com/api/v3/coins/bitcoin/market_chart")) return historyGate.promise;
      return Promise.reject(new Error(`Unexpected URL: ${url}`));
    };

    const finalPromise = fetchMarketData(0, (partial) => {
      const btc = partial.kpis.find((k) => k.id === "btc");
      if (btc) btcSnapshots.push({ value: btc.value, sparklineLen: (btc.sparkline ?? []).length });
    });

    await new Promise((r) => setTimeout(r, 30));
    assert.ok(btcSnapshots.length >= 1, "BTC price should be emitted before history resolves");
    assert.equal(btcSnapshots[0]!.value, 71000);
    assert.equal(btcSnapshots[0]!.sparklineLen, 0);

    historyGate.resolve(json({ prices: [[1, 70000], [2, 70500], [3, 71000]] }));
    const final = await finalPromise;
    const btc = final.kpis.find((k) => k.id === "btc");
    assert.ok(btc);
    assert.equal(btc.value, 71000);
    assert.deepEqual(btc.sparkline, [70000, 70500, 71000]);
    assert.ok(btcSnapshots.some((s) => s.sparklineLen > 0), "a later update should include history");
  });

  it("isolates provider failures and keeps other KPIs", async () => {
    mockFetch = (input) => {
      const url = String(input);
      if (url.includes("finance.yahoo.com") && url.includes("BZ%3DF")) return Promise.reject(new Error("yahoo brent down"));
      if (url.includes("finance.yahoo.com") && url.includes("GC%3DF")) return Promise.resolve(yahoo("GC=F", 3000));
      if (url.includes("finance.yahoo.com") && url.includes("DX-Y.NYB")) return Promise.resolve(yahoo("DX-Y.NYB", 100));
      if (url.includes("nobitex.ir/v3/orderbook/USDTIRT")) return Promise.resolve(new Response("forbidden", { status: 403 }));
      if (url.includes("nobitex.ir/market/stats")) return Promise.resolve(json({ status: "ok", stats: { "usdt-rls": { bestSell: "11000000", bestBuy: "10900000", latest: "10950000" } } }));
      if (url.includes("estjt.ir/wp-admin/admin-ajax.php")) return Promise.resolve(json({ success: false }));
      if (url.includes("estjt.ir/tv/")) return Promise.resolve(new Response("<html>طلا ۱۸ عیار</html><div>۲۶,۴۸۱,۰۰۰</div>", { status: 200, headers: { "Content-Type": "text/html" } }));
      if (url.includes("coingecko.com/api/v3/simple/price")) return Promise.resolve(json({ bitcoin: { usd: 70000, usd_24h_change: 1.2 } }));
      if (url.includes("coingecko.com/api/v3/coins/bitcoin/market_chart")) return Promise.resolve(json({ prices: [[1, 70000]] }));
      return Promise.reject(new Error(`Unexpected URL: ${url}`));
    };

    const result = await fetchMarketData(0);
    const ids = result.kpis.map((k) => k.id);
    assert.ok(!ids.includes("brent"), "failed provider should be absent");
    assert.ok(ids.includes("gold"));
    assert.ok(ids.includes("gold_18k"), "estjt HTML fallback should work");
    assert.ok(ids.includes("usdt_irt"), "nobitex fallback should work");
    assert.ok(ids.includes("btc"));
  });
});
