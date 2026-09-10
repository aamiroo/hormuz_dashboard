import { describe, it, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import { fetchNobitexUsdt, fetchEstjtGold18k } from "../live-providers.ts";

// ── Mock fetch ──
type FetchFn = typeof globalThis.fetch;
let mockFetch: ((...a: Parameters<FetchFn>) => Promise<Response>) | null = null;
const originalFetch = globalThis.fetch;

function mockJsonResponse(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

function mockHtmlResponse(html: string, status = 200): Response {
  return new Response(html, {
    status,
    headers: { "Content-Type": "text/html; charset=utf-8" },
  });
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

describe("fetchNobitexUsdt", () => {
  it("parses valid orderbook response", async () => {
    mockFetch = () => Promise.resolve(mockJsonResponse({
      status: "ok",
      asks: [[10985000, 500], [10990000, 300]],
      bids: [[10975000, 400], [10970000, 200]],
      lastTradePrice: 10980000,
    }));

    const result = await fetchNobitexUsdt();
    // Nobitex quotes in Rial, divide by 10 for Toman
    assert.equal(result.bestAskToman, 1098500);
    assert.equal(result.bestBidToman, 1097500);
    assert.equal(result.lastTradeToman, 1098000);
  });

  it("rejects non-ok status", async () => {
    mockFetch = () => Promise.resolve(mockJsonResponse({ status: "error" }));

    await assert.rejects(
      () => fetchNobitexUsdt(),
      /Nobitex returned error status/,
    );
  });

  it("rejects missing fields", async () => {
    mockFetch = () => Promise.resolve(mockJsonResponse({
      status: "ok",
      // Missing asks, bids, lastTradePrice
    }));

    await assert.rejects(
      () => fetchNobitexUsdt(),
      /Nobitex response missing/,
    );
  });

  it("handles network failure", async () => {
    mockFetch = () => Promise.reject(new Error("ECONNREFUSED"));

    await assert.rejects(
      () => fetchNobitexUsdt(),
      /ECONNREFUSED/,
    );
  });

  it("handles HTTP 500", async () => {
    mockFetch = () => Promise.resolve(new Response("Internal Server Error", { status: 500 }));

    await assert.rejects(
      () => fetchNobitexUsdt(),
      /500/,
    );
  });

  it("divides Rial values by 10 to get Toman", async () => {
    mockFetch = () => Promise.resolve(mockJsonResponse({
      status: "ok",
      asks: [[11000000, 100]],
      bids: [[10990000, 100]],
      lastTradePrice: 10995000,
    }));

    const result = await fetchNobitexUsdt();
    // Verify /10 conversion: Rial → Toman
    assert.equal(result.bestAskToman, 1100000);
    assert.equal(result.bestBidToman, 1099000);
    assert.equal(result.lastTradeToman, 1099500);
  });
});

describe("fetchEstjtGold18k", () => {
  it("parses gold 18k price from Persian HTML", async () => {
    const html = `
      <html><body>
        <table>
          <tr><td>طلا ۱۸ عیار</td><td>۹,۸۵۰,۰۰۰</td></tr>
        </table>
      </body></html>
    `;
    mockFetch = () => Promise.resolve(mockHtmlResponse(html));

    const price = await fetchEstjtGold18k();
    assert.equal(price, 9850000);
  });

  it("parses Arabic digits", async () => {
    const html = `
      <html><body>
        <div>طلا ۱۸ عیار</div>
        <div>٨,٥٠٠,٠٠٠</div>
      </body></html>
    `;
    mockFetch = () => Promise.resolve(mockHtmlResponse(html));

    const price = await fetchEstjtGold18k();
    assert.equal(price, 8500000);
  });

  it("parses mixed comma separators", async () => {
    const html = `سایر محتوا طلا ۱۸ عیار ۱۲,۳۴۵,۶۷۸ بعد از`;
    mockFetch = () => Promise.resolve(mockHtmlResponse(html));

    const price = await fetchEstjtGold18k();
    assert.equal(price, 12345678);
  });

  it("rejects when label not found", async () => {
    const html = "<html><body>No gold price here</body></html>";
    mockFetch = () => Promise.resolve(mockHtmlResponse(html));

    await assert.rejects(
      () => fetchEstjtGold18k(),
      /Could not find طلا ۱۸ عیار label/,
    );
  });

  it("rejects when price cannot be parsed near label", async () => {
    const html = "طلا ۱۸ عیار --- no-number-here ---";
    mockFetch = () => Promise.resolve(mockHtmlResponse(html));

    await assert.rejects(
      () => fetchEstjtGold18k(),
      /Found label but could not parse price/,
    );
  });

  it("handles network failure", async () => {
    mockFetch = () => Promise.reject(new Error("ETIMEDOUT"));

    await assert.rejects(
      () => fetchEstjtGold18k(),
      /ETIMEDOUT/,
    );
  });

  it("handles HTTP error", async () => {
    mockFetch = () => Promise.resolve(new Response("Service Unavailable", { status: 503 }));

    await assert.rejects(
      () => fetchEstjtGold18k(),
      /estjt\.ir HTTP 503/,
    );
  });

  it("returns integer price (Toman)", async () => {
    const html = `طلا ۱۸ عیار ۱۹,۷۶۰,۹۰۰`;
    mockFetch = () => Promise.resolve(mockHtmlResponse(html));

    const price = await fetchEstjtGold18k();
    assert.equal(typeof price, "number");
    assert.ok(Number.isFinite(price));
    assert.ok(price > 0);
    assert.equal(price, 19760900);
  });
});
