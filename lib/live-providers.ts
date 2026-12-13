import type { KpiMetric, NewsItem, PricePoint, VesselCollection, VesselFeature, VesselType } from "./types";

const DEFAULT_NEWS_FEEDS = [
  // فارسی – real Persian RSS feeds (not Google News which geo-adapts to English)
  "https://www.irna.ir/rss",
  "https://www.mehrnews.com/rss",
  "https://www.isna.ir/rss",
  // انگلیسی
  "https://news.google.com/rss/search?q=Strait%20of%20Hormuz%20OR%20Hormuz%20shipping&hl=en-US&gl=US&ceid=US:en",
  "https://news.google.com/rss/search?q=Brent%20oil%20OR%20Persian%20Gulf%20oil&hl=en-US&gl=US&ceid=US:en",
];

const GDELT_URL = "https://api.gdeltproject.org/api/v2/doc/doc?query=(%22Strait%20of%20Hormuz%22%20OR%20Hormuz)%20(ships%20OR%20oil%20OR%20Iran)&mode=artlist&format=json&maxrecords=40&sort=datedesc";

// ── Tindex (Iranian market data: USD, Gold 18K, etc.) ──
const TINDEX_BASE = "https://tindex.app";
const TINDEX_TOKEN = process.env.TENDIX_API_TOKEN?.trim();

interface TindexResponse<T = Record<string, unknown>> {
  success: boolean;
  data?: T;
  retry_after?: number;
  message_en?: string;
}

let tindexCooldownUntil = 0;

async function tindexFetch<T>(path: string): Promise<T> {
  if (!TINDEX_TOKEN) throw new Error("No Tindex token");
  if (Date.now() < tindexCooldownUntil) throw new Error("Tindex rate-limited, cooling down");
  const json = await fetchJson<TindexResponse<T>>(
    `${TINDEX_BASE}${path}`,
    { headers: { Authorization: `Bearer ${TINDEX_TOKEN}`, Accept: "application/json" } },
  );
  if (!json.success || !json.data) throw new Error(json.message_en ?? "Tindex request failed");
  return json.data;
}

async function fetchJson<T>(url: string, init?: RequestInit): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 12_000);
  try {
    const response = await fetch(url, { ...init, signal: controller.signal, cache: "no-store" });
    if (!response.ok) {
      const err = new Error(`${response.status} ${response.statusText}`) as Error & { status?: number; retryAfter?: number };
      err.status = response.status;
      if (response.status === 429) {
        // Tindex sends retry_after in JSON body, not headers
        try {
          const body = await response.json() as { retry_after?: number };
          if (body.retry_after) err.retryAfter = body.retry_after;
        } catch { /* ignore parse errors */ }
        if (!err.retryAfter) {
          const retryAfter = Number(response.headers.get("retry-after") ?? response.headers.get("x-ratelimit-retry-after"));
          if (Number.isFinite(retryAfter) && retryAfter > 0) err.retryAfter = retryAfter;
        }
        if (!err.retryAfter) err.retryAfter = 60; // safe default
      }
      throw err;
    }
    return (await response.json()) as T;
  } finally {
    clearTimeout(timer);
  }
}

// ── Nobitex (USDT/IRT orderbook from Iranian crypto exchange) ──
const NOBITEX_URL = "https://apiv2.nobitex.ir/v3/orderbook/USDTIRT";
const IRPRICES_USER_AGENT = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36";

interface NobitexOrderbook {
  status: string;
  asks?: [number, number][];
  bids?: [number, number][];
  lastTradePrice?: number;
}

interface NobitexUsdtResult {
  bestAskToman: number;
  bestBidToman: number;
  lastTradeToman: number;
}

interface NobitexMarketStats {
  status?: string;
  stats?: Record<string, { bestSell?: string; bestBuy?: string; latest?: string }>;
}

// The v3 orderbook route is blocked/deprecated on some networks (HTTP 403),
// so fall back to the market stats endpoint, which returns Rial strings.
async function fetchNobitexUsdtFromStats(): Promise<NobitexUsdtResult> {
  const json = await fetchJson<NobitexMarketStats>(
    "https://apiv2.nobitex.ir/market/stats?srcCurrency=usdt&dstCurrency=rls",
    { headers: { "User-Agent": IRPRICES_USER_AGENT } },
  );
  if (json.status !== "ok") throw new Error(`Nobitex returned error status: ${json.status}`);
  const stat = json.stats?.["usdt-rls"];
  const bestAsk = Number(stat?.bestSell);
  const bestBid = Number(stat?.bestBuy);
  const lastTrade = Number(stat?.latest);
  if (![bestAsk, bestBid, lastTrade].every((n) => Number.isFinite(n) && n > 0)) {
    throw new Error("Nobitex stats response missing bestSell/bestBuy/latest");
  }
  return {
    bestAskToman: bestAsk / 10,
    bestBidToman: bestBid / 10,
    lastTradeToman: lastTrade / 10,
  };
}

export async function fetchNobitexUsdt(): Promise<NobitexUsdtResult> {
  try {
    const json = await fetchJson<NobitexOrderbook>(NOBITEX_URL, {
      headers: { "User-Agent": IRPRICES_USER_AGENT },
    });
    if (json.status !== "ok") throw new Error(`Nobitex returned error status: ${json.status}`);
    const bestAsk = json.asks?.[0]?.[0];
    const bestBid = json.bids?.[0]?.[0];
    const lastTrade = json.lastTradePrice;
    if (bestAsk == null || bestBid == null || lastTrade == null) {
      throw new Error("Nobitex response missing asks/bids/lastTradePrice");
    }
    // Nobitex quotes in Rial (IRT). Divide by 10 for Toman.
    return {
      bestAskToman: bestAsk / 10,
      bestBidToman: bestBid / 10,
      lastTradeToman: lastTrade / 10,
    };
  } catch (orderbookError) {
    try {
      return await fetchNobitexUsdtFromStats();
    } catch {
      // Preserve the orderbook error so callers/tests see the original cause.
      throw orderbookError;
    }
  }
}

// ── estjt.ir (Gold 18K / طلا ۱۸ عیار from Iranian gold price site) ──
const ESTJT_URL = "https://www.estjt.ir/tv/";
const PERSIAN_DIGITS = "۰۱۲۳۴۵۶۷۸۹";
const ARABIC_DIGITS = "٠١٢٣٤٥٦٧٨٩";
const DIGIT_MAP: Record<string, string> = {};
for (let i = 0; i < PERSIAN_DIGITS.length; i++) DIGIT_MAP[PERSIAN_DIGITS[i]!] = String(i);
for (let i = 0; i < ARABIC_DIGITS.length; i++) DIGIT_MAP[ARABIC_DIGITS[i]!] = String(i);


async function fetchEstjtGold18kFromHtml(timeoutMs = 8_000): Promise<number> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(ESTJT_URL, {
      headers: { "User-Agent": IRPRICES_USER_AGENT, "Accept-Language": "fa,en-US;q=0.9,en;q=0.8" },
      signal: controller.signal,
      cache: "no-store",
    });
    if (!res.ok) throw new Error(`estjt.ir HTTP ${res.status}`);
    const html = await res.text();
    const label = "طلا ۱۸ عیار";
    const idx = html.indexOf(label);
    if (idx === -1) throw new Error("Could not find طلا ۱۸ عیار label on estjt.ir page");
    const window = html.slice(idx, idx + 300);
    const match = window.slice(label.length).match(/[\d۰-۹٠-٩,٬]{4,}/);
    if (!match) throw new Error("Found label but could not parse price near it on estjt.ir");
    const normalized = match[0]
      .split("")
      .map((ch) => DIGIT_MAP[ch] ?? ch)
      .join("")
      .replace(/[,٬]/g, "");
    const price = parseInt(normalized, 10);
    if (!Number.isFinite(price) || price <= 0) throw new Error(`Could not convert estjt.ir parsed value to int: ${match[0]}`);
    return price;
  } finally {
    clearTimeout(timer);
  }
}

export async function fetchEstjtGold18k(): Promise<number> {
  const primaryTimeoutMs = 8_000;
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), primaryTimeoutMs);
    let json: {
      success?: boolean;
      data?: { IRG18?: { value?: number | string } };
    };
    try {
      const res = await fetch("https://www.estjt.ir/wp-admin/admin-ajax.php", {
        method: "POST",
        headers: {
          "User-Agent": IRPRICES_USER_AGENT,
          "Content-Type": "application/x-www-form-urlencoded; charset=UTF-8",
          Accept: "application/json",
        },
        body: "action=tablotala_timer",
        signal: controller.signal,
        cache: "no-store",
      });
      if (!res.ok) throw new Error(`estjt.ir HTTP ${res.status}`);
      json = (await res.json()) as typeof json;
    } finally {
      clearTimeout(timer);
    }

    const raw = json.data?.IRG18?.value;
    const price = typeof raw === "string" ? Number(raw) : raw;

    if (
      !json.success ||
      typeof price !== "number" ||
      !Number.isFinite(price) ||
      price <= 0
    ) {
      throw new Error("Invalid IRG18 price from estjt.ir");
    }

    return price;
  } catch {
    return fetchEstjtGold18kFromHtml(8_000);
  }
}


interface YahooChartResponse {
  chart?: { result?: Array<{ meta?: { regularMarketPrice?: number; previousClose?: number }; timestamp?: number[]; indicators?: { quote?: Array<{ close?: Array<number | null> }> } }> };
}

async function yahooChart(symbol: string, range = "5d", interval = "5m") {
  const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(symbol)}?range=${range}&interval=${interval}&events=div%2Csplits`;
  const json = await fetchJson<YahooChartResponse>(url, { headers: { "User-Agent": "HormuzDashboard/1.0" } });
  const result = json.chart?.result?.[0];
  if (!result) throw new Error(`Yahoo Finance returned no result for ${symbol}`);
  const timestamps = result.timestamp ?? [];
  const closes = result.indicators?.quote?.[0]?.close ?? [];
  const points = timestamps
    .map((ts, i) => ({ t: new Date(ts * 1000).toISOString(), value: closes[i] ?? null }))
    .filter((p): p is { t: string; value: number } => typeof p.value === "number" && Number.isFinite(p.value));
  const current = result.meta?.regularMarketPrice ?? points.at(-1)?.value;
  const previous = result.meta?.previousClose ?? points.at(-2)?.value;
  if (typeof current !== "number") throw new Error(`Yahoo Finance has no current price for ${symbol}`);
  const changePct = typeof previous === "number" && previous !== 0 ? ((current - previous) / previous) * 100 : 0;
  return { current, changePct, points };
}

function metric(id: KpiMetric["id"], labelFa: string, value: number, unit: string, changePct: number, sparkline: number[], source: string, bestAsk?: number, bestBid?: number): KpiMetric {
  const m: KpiMetric = {
    id,
    labelFa,
    value: Number(value.toFixed(2)),
    unit,
    changePct: Number(changePct.toFixed(2)),
    direction: changePct > 0.05 ? "up" : changePct < -0.05 ? "down" : "flat",
    updatedAt: new Date().toISOString(),
    sparkline: sparkline.map((v) => Math.round(v * 100) / 100).slice(-24),
    source,
  };
  if (bestAsk != null) m.bestAsk = Number(bestAsk.toFixed(0));
  if (bestBid != null) m.bestBid = Number(bestBid.toFixed(0));
  return m;
}

export function buildTrafficKpi(count: number, previousCount?: number): KpiMetric {
  const changePct =
    typeof previousCount === "number" && previousCount > 0
      ? ((count - previousCount) / previousCount) * 100
      : 0;
  return metric(
    "hormuz_traffic",
    "ترافیک کشتی‌ها",
    count,
    "شناور",
    changePct,
    [],
    "AIS",
  );
}

export interface MarketData {
  kpis: KpiMetric[];
  priceSeries: PricePoint[];
}

export async function fetchMarketData(
  trafficCount = 0,
  onPartial?: (update: MarketData) => void,
): Promise<MarketData> {
  const startedAt = Date.now();
  console.log("[MARKET-PERF] refresh_start");
  let firstKpiLogged = false;
  let firstBroadcastLogged = false;

  let brent: Awaited<ReturnType<typeof yahooChart>> | null = null;
  let gold: Awaited<ReturnType<typeof yahooChart>> | null = null;
  let dxy: Awaited<ReturnType<typeof yahooChart>> | null = null;
  let nobitex: NobitexUsdtResult | null = null;
  let estjtGold: number | null = null;
  let estjtGoldSource = "estjt.ir";
  let btcUsd = 0;
  let btcChangePct = 0;
  let btcHistory: number[] = [];
  let btcPriceOk = false;

  const safeVal = (v: number | null | undefined, fallback: number): number =>
    typeof v === "number" && Number.isFinite(v) ? v : fallback;

  const build = (): MarketData => {
    const kpis: KpiMetric[] = [];
    if (brent) kpis.push(metric("brent", "نفت برنت", brent.current, "$/bbl", brent.changePct, brent.points.map((p) => p.value), "Yahoo Finance"));
    if (gold) kpis.push(metric("gold", "طلای جهانی", gold.current, "$/oz", gold.changePct, gold.points.map((p) => p.value), "Yahoo Finance"));
    if (estjtGold !== null) kpis.push(metric("gold_18k", "طلای ۱۸ عیار", estjtGold, "تومان/گرم", 0, [], estjtGoldSource));
    if (btcPriceOk) kpis.push(metric("btc", "بیت‌کوین", btcUsd, "$", btcChangePct, btcHistory, "CoinGecko"));
    if (nobitex) kpis.push(metric("usdt_irt", "تتر/تومان", nobitex.lastTradeToman, "تومان", 0, [nobitex.bestBidToman, nobitex.lastTradeToman, nobitex.bestAskToman], "Nobitex", nobitex.bestAskToman, nobitex.bestBidToman));
    if (dxy) kpis.push(metric("dxy", "شاخص دلار (DXY)", dxy.current, "index", dxy.changePct, dxy.points.map((p) => p.value), "Yahoo Finance"));
    kpis.push(buildTrafficKpi(trafficCount));

    const brentPts = brent?.points ?? [];
    const goldPts = gold?.points ?? [];
    const dxyPts = dxy?.points ?? [];
    const maxLen = Math.max(brentPts.length, goldPts.length, dxyPts.length, btcHistory.length, 0);
    const points: PricePoint[] = maxLen === 0 ? [] : Array.from({ length: Math.min(maxLen, 288) }, (_, i) => {
      const bIdx = Math.min(i, brentPts.length - 1);
      const gIdx = Math.min(i, goldPts.length - 1);
      const dIdx = Math.min(i, dxyPts.length - 1);
      return {
        t: brentPts[bIdx]?.t ?? goldPts[gIdx]?.t ?? dxyPts[dIdx]?.t ?? new Date().toISOString(),
        brent: safeVal(brentPts[bIdx]?.value, brent?.current ?? 0),
        gold: safeVal(goldPts[gIdx]?.value, gold?.current ?? 0),
        btc: safeVal(btcHistory[Math.min(i, btcHistory.length - 1)], 0),
        dxy: safeVal(dxyPts[dIdx]?.value, dxy?.current ?? 0),
      } satisfies PricePoint;
    });

    return { kpis, priceSeries: points };
  };

  const emit = (source: string) => {
    if (!onPartial) return;
    const snapshot = build();
    // Only emit when we have at least one real market KPI (traffic is always present).
    if (!snapshot.kpis.some((k) => k.id !== "hormuz_traffic")) return;
    if (!firstBroadcastLogged) {
      firstBroadcastLogged = true;
      console.log(`[MARKET-PERF] first_broadcast ${Date.now() - startedAt}ms (${source})`);
    }
    onPartial(snapshot);
  };

  const tasks: Promise<void>[] = [];

  const run = (name: string, fn: () => Promise<void>, opts?: { emit?: boolean; countsAsFirstKpi?: boolean }) => {
    tasks.push((async () => {
      const t0 = Date.now();
      try {
        await fn();
        console.log(`[MARKET-PERF] provider_ok ${name} ${Date.now() - t0}ms`);
        const countsAsFirstKpi = opts?.countsAsFirstKpi ?? true;
        if (countsAsFirstKpi && !firstKpiLogged) {
          firstKpiLogged = true;
          console.log(`[MARKET-PERF] first_valid_kpi ${Date.now() - startedAt}ms (${name})`);
        }
        if (opts?.emit !== false) emit(name);
      } catch (e) {
        console.warn(`[MARKET-PERF] provider_fail ${name} ${Date.now() - t0}ms:`, (e as Error).message);
      }
    })());
  };

  run("yahoo-brent", async () => { brent = await yahooChart("BZ=F"); });
  run("yahoo-gold", async () => { gold = await yahooChart("GC=F"); });
  run("yahoo-dxy", async () => { dxy = await yahooChart("DX-Y.NYB"); });
  run("nobitex-usdt", async () => { nobitex = await fetchNobitexUsdt(); });
  run("estjt-gold18k", async () => {
    try {
      estjtGold = await fetchEstjtGold18k();
      estjtGoldSource = "estjt.ir";
    } catch (e) {
      const tindex = await fetchTindexGold18k();
      if (tindex?.price && Number.isFinite(tindex.price) && tindex.price > 0) {
        estjtGold = tindex.price;
        estjtGoldSource = "Tindex";
        return;
      }
      throw e;
    }
  });

  // Bitcoin: prefer Yahoo (single request, same provider family as other USD assets); fallback to CoinGecko for compatibility.
  let resolveBtcPrimary!: () => void;
  const btcPrimaryDone = new Promise<void>((resolve) => { resolveBtcPrimary = resolve; });

  run("btc-price", async () => {
    try {
      const btc = await yahooChart("BTC-USD");
      btcUsd = btc.current;
      btcChangePct = btc.changePct;
      btcHistory = btc.points.map((p) => Math.round(p.value * 100) / 100);
      btcPriceOk = true;
      return;
    } catch {
      // Fallback: preserve existing CoinGecko behavior.
    } finally {
      resolveBtcPrimary();
    }

    const btc = await fetchCoinGeckoBtcPrice();
    btcUsd = btc.price;
    btcChangePct = btc.changePct;
    btcPriceOk = true;
  });
  run("btc-history", async () => {
    await btcPrimaryDone;
    // Yahoo path already provided history; only fetch CoinGecko history when fallback price path was used.
    if (btcHistory.length > 0) return;
    const history = await fetchCoinGeckoBtcHistory();
    btcHistory = history;
    if (btcPriceOk) emit("btc-history");
  }, { emit: false, countsAsFirstKpi: false });

  await Promise.allSettled(tasks);

  const final = build();
  if (!final.kpis.some((k) => k.id !== "hormuz_traffic")) {
    throw new Error("All market providers failed — cannot build market KPIs");
  }

  console.log(`[MARKET-PERF] refresh_complete ${Date.now() - startedAt}ms`);
  return final;
}

async function fetchUsdIrr(): Promise<{ rate: number; changePct: number; history: number[]; source: string }> {
  // Tindex: direct Iranian market USD rate (Toman) → ×10 for internal Rial
  try {
    const data = await tindexFetch<{ price?: number; change?: number; spark?: number[] }>(
      "/api/public/indicators/Foreign-Currency/USD-EXCHANGE-RATE",
    );
    const toman = data.price;
    if (toman && Number.isFinite(toman)) {
      return {
        rate: toman * 10,
        changePct: data.change ?? 0,
        history: (data.spark ?? [toman]).map((p) => p * 10),
        source: "Tindex",
      };
    }
  } catch (e) {
    console.warn("[TINDEX] USD failed:", (e as Error).message);
    if ((e as any).status === 429) tindexCooldownUntil = Date.now() + ((e as any).retryAfter ?? 60) * 1000;
  }

  const custom = process.env.USD_IRR_API_URL;
  if (custom) {
    const json = await fetchJson<Record<string, unknown>>(custom);
    const raw = Number(json.rate ?? json.irr ?? json.value ?? (json.rates as Record<string, unknown> | undefined)?.IRR);
    if (!Number.isFinite(raw)) throw new Error("USD_IRR_API_URL response has no numeric rate");
    return { rate: raw, changePct: Number(json.changePct ?? 0), history: [raw], source: "Configured FX provider" };
  }

  // Alanchand API: returns { usd: { sell, dayChange, ... } }
  // Alanchand quotes in Toman. All other providers quote Rial, so multiply by 10
  // to normalise to Rial — the caller divides by 10 to get display Toman.
  const alanchandUrl = process.env.ALANCHAND_API_URL?.trim();
  if (alanchandUrl) {
    const json = await fetchJson<{ usd?: { sell?: number; buy?: number; dayChange?: number } }>(alanchandUrl);
    const tomanRate = json.usd?.sell ?? json.usd?.buy;
    if (!tomanRate || !Number.isFinite(tomanRate)) throw new Error("Alanchand API did not return USD rate");
    return { rate: tomanRate * 10, changePct: Number(json.usd?.dayChange ?? 0), history: [tomanRate * 10], source: "Alanchand (Toman→Rial)" };
  }

  const json = await fetchJson<{ rates?: Record<string, number> }>("https://open.er-api.com/v6/latest/USD");
  const rate = json.rates?.IRR;
  if (!rate) throw new Error("ExchangeRate API did not return IRR");
  return { rate, changePct: 0, history: [rate], source: "ExchangeRate-API (official-rate feed)" };
}

async function fetchCoinGeckoBtcPrice(): Promise<{ price: number; changePct: number }> {
  const priceData = await fetchJson<{ bitcoin?: { usd?: number; usd_24h_change?: number } }>(
    "https://api.coingecko.com/api/v3/simple/price?ids=bitcoin&vs_currencies=usd&include_24hr_change=true",
  );
  const price = priceData.bitcoin?.usd;
  if (!price || !Number.isFinite(price)) throw new Error("CoinGecko BTC price missing");
  const changePct = priceData.bitcoin?.usd_24h_change ?? 0;
  return { price, changePct: Math.round(changePct * 100) / 100 };
}

async function fetchCoinGeckoBtcHistory(): Promise<number[]> {
  const chartData = await fetchJson<{ prices?: [number, number][] }>(
    "https://api.coingecko.com/api/v3/coins/bitcoin/market_chart?vs_currency=usd&days=30",
  );
  return (chartData.prices ?? []).map(([, v]) => Math.round(v * 100) / 100);
}

async function fetchTindexGold18k(): Promise<{ price: number; changePct: number; sparkline: number[] } | null> {
  try {
    const data = await tindexFetch<{ price?: number; change?: number; spark?: number[] }>(
      "/api/public/indicators/precious-metals/GOLD-18K",
    );
    if (data.price && Number.isFinite(data.price)) {
      return { price: data.price, changePct: data.change ?? 0, sparkline: data.spark ?? [] };
    }
  } catch (e) {
    console.warn("[TINDEX] GOLD-18K failed:", (e as Error).message);
    if ((e as any).status === 429) tindexCooldownUntil = Date.now() + ((e as any).retryAfter ?? 60) * 1000;
  }
  return null;
}

function parseXmlItems(xml: string) {
  const channelTitle = decodeXml(readTag(xml, "title") ?? "") || "";
  const itemBlocks = [...xml.matchAll(/<item[\s\S]*?<\/item>/gi)].map((m) => m[0]);
  return itemBlocks.map((block) => ({
    title: decodeXml(readTag(block, "title") ?? ""),
    link: decodeXml(readTag(block, "link") ?? ""),
    pubDate: decodeXml(readTag(block, "pubDate") ?? ""),
    source: decodeXml(readTag(block, "source") ?? "") || channelTitle.replace(/\s*\|.*$/, "").replace(/\s*News Agency.*$/i, "").trim() || "News",
  })).filter((x) => x.title && x.link);
}

function readTag(xml: string, tag: string) {
  const match = xml.match(new RegExp(`<${tag}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${tag}>`, "i"));
  return match?.[1]?.trim();
}

function decodeXml(value: string) {
  return value.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'");
}

function classifyNews(title: string): { category: NewsItem["category"]; importance: NonNullable<NewsItem["importance"]> } {
  const t = title.toLowerCase();
  const critical = /(attack|strike|closure|blockade|war|missile|seized|explosion|collision|حمله|بسته\s*شدن|انسداد|جنگ|موشک|توقیف|انفجار|برخورد)/.test(t);
  const high = /(hormuz|iran|israel|tanker|shipping|oil|lng|sanction|military|navy|هرمز|ایران|اسرائیل|نفتکش|کشتیرانی|نفت|تحریم|نظامی|نیروی\s*دریایی)/.test(t);
  const category: NewsItem["category"] =
    /(oil|brent|lng|energy|نفت|برنت|انرژی|گاز)/.test(t) ? "Energy"
    : /(ship|tanker|maritime|port|کشتی|نفتکش|بندر|دریایی)/.test(t) ? "Shipping"
    : /(security|military|navy|attack|strike|امنیت|نظامی|حمله)/.test(t) ? "Security"
    : /(market|dollar|gold|بازار|دلار|طلا)/.test(t) ? "Markets"
    : /(hormuz|iran|gulf|هرمز|خلیج)/.test(t) ? "Hormuz"
    : "Geopolitics";
  return { category, importance: critical ? "critical" : high ? "high" : "medium" };
}

async function fetchGdeltNews(): Promise<NewsItem[]> {
  const gdelt = await fetchJson<{
    articles?: Array<{
      url?: string;
      title?: string;
      seendate?: string;
      domain?: string;
    }>;
  }>(GDELT_URL);

  const items: NewsItem[] = [];
  for (const item of gdelt.articles ?? []) {
    if (!item.url || !item.title) continue;
    const { category, importance } = classifyNews(item.title);
    const rawDate = item.seendate ?? "";
    const parsed = rawDate
      ? new Date(rawDate.replace(/^(\d{4})(\d{2})(\d{2})/, "$1-$2-$3").replace(/(\d{2})(\d{2})(\d{2})$/, "$1:$2:$3"))
      : new Date();
    items.push({
      id: item.url,
      titleFa: item.title,
      titleEn: item.title,
      lang: "en" as const,
      sourceFa: item.domain ?? "GDELT",
      url: item.url,
      publishedAt: Number.isNaN(parsed.getTime()) ? new Date().toISOString() : parsed.toISOString(),
      category,
      importance,
    });
  }
  return items;
}

async function fetchRssFeed(feed: string): Promise<NewsItem[]> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 10_000);
  try {
    const response = await fetch(feed, {
      headers: {
        "User-Agent": "Mozilla/5.0 (compatible; HormuzDashboard/1.0)",
        Accept: "application/rss+xml, application/xml, text/xml, */*",
      },
      cache: "no-store",
      signal: controller.signal,
    });
    if (!response.ok) return [];
    const xml = await response.text();
    const isFa = /hl=fa|ceid=IR|irna\.ir|mehrnews\.com|isna\.ir/i.test(feed);
    const items: NewsItem[] = [];
    for (const item of parseXmlItems(xml)) {
      const publishedAt = new Date(item.pubDate || Date.now());
      if (Number.isNaN(publishedAt.getTime())) continue;
      const { category, importance } = classifyNews(item.title);
      items.push({
        id: `${item.link}|${item.pubDate}`,
        titleFa: isFa ? item.title : item.title,
        titleEn: !isFa ? item.title : undefined,
        lang: isFa ? "fa" as const : "en" as const,
        sourceFa: item.source,
        url: item.link,
        publishedAt: publishedAt.toISOString(),
        category,
        importance,
      });
    }
    return items;
  } finally {
    clearTimeout(timer);
  }
}

function normalizeAndRankNews(items: NewsItem[]): NewsItem[] {
  // Never let an old cached article masquerade as current intelligence.
  const cutoff = Date.now() - Number(process.env.NEWS_MAX_AGE_MS ?? 72 * 60 * 60 * 1000);
  const unique = new Map<string, NewsItem>();
  for (const item of items) {
    // Validate: must have URL, valid timestamp, non-empty title
    const ts = Date.parse(item.publishedAt);
    if (!Number.isFinite(ts) || ts < cutoff) continue;
    if (!item.url || !/^https?:\/\//i.test(item.url)) continue;
    if (!item.titleFa?.trim()) continue;
    // Normalize title without mutating source objects unexpectedly.
    const normalized: NewsItem = {
      ...item,
      titleFa: item.titleFa.trim().slice(0, 500),
      titleEn: item.titleEn ? item.titleEn.trim().slice(0, 500) : item.titleEn,
    };
    unique.set(normalized.url, normalized);
  }

  return [...unique.values()]
    .sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt))
    .slice(0, 40);
}

export async function fetchNews(onPartial?: (items: NewsItem[]) => void): Promise<NewsItem[]> {
  const feeds = (process.env.NEWS_RSS_FEEDS || DEFAULT_NEWS_FEEDS.join(","))
    .split(",")
    .map((x) => x.trim())
    .filter(Boolean);

  // Fetch GDELT and all RSS feeds concurrently. Each source is isolated.
  const tasks = [
    fetchGdeltNews(),
    ...feeds.map((feed) => fetchRssFeed(feed)),
  ];

  const all: NewsItem[] = [];
  let partialCount = 0;
  await Promise.allSettled(tasks.map(async (task) => {
    const result = await task;
    if (result.length > 0) {
      all.push(...result);
      partialCount += 1;
      onPartial?.(normalizeAndRankNews(all));
    }
  }));

  const final = normalizeAndRankNews(all);
  if (partialCount === 0) onPartial?.(final);
  return final;
}



export function emptyVessels(): VesselCollection {
  return { type: "FeatureCollection", features: [], meta: { count: 0, updatedAt: new Date().toISOString(), source: "aisstream" } };
}

export function normalizeAisPosition(message: unknown, previous?: VesselFeature): VesselFeature | null {
  try {
    const payload = message as { Message?: { PositionReport?: Record<string, unknown> }; MetaData?: Record<string, unknown> };
    const p = payload.Message?.PositionReport;
    const metadata = payload.MetaData ?? {};
    if (!p || typeof p.UserID !== "number" || typeof p.Latitude !== "number" || typeof p.Longitude !== "number") return null;
    const lat = p.Latitude;
    const lon = p.Longitude;
    // Coordinate bounds check
    if (!Number.isFinite(lat) || !Number.isFinite(lon)) return null;
    if (lat < -90 || lat > 90 || lon < -180 || lon > 180) return null;
    const mmsi = String(p.UserID);
    const name = String(metadata.ShipName ?? previous?.properties.name ?? `MMSI ${mmsi}`);
    const vesselType = mapVesselType(metadata.ShipType ?? previous?.properties.vesselType, name);
    return {
      type: "Feature",
      geometry: { type: "Point", coordinates: [lon, lat] },
      properties: {
        mmsi,
        imo: previous?.properties.imo,
        name,
        vesselType,
        speedKnots: safeAisNum(p.Sog ?? previous?.properties.speedKnots),
        headingDeg: safeAisNum(p.TrueHeading ?? previous?.properties.headingDeg ?? p.Cog),
        courseDeg: safeAisNum(p.Cog ?? previous?.properties.courseDeg),
        flag: previous?.properties.flag,
        destination: previous?.properties.destination,
        eta: previous?.properties.eta,
        updatedAt: new Date().toISOString(),
      },
    };
  } catch {
    return null; // Never let malformed AIS data crash the pipeline
  }
}

function safeAisNum(v: unknown, fallback = 0): number {
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
}

function mapVesselType(type: unknown, name = ""): VesselType {
  const n = Number(type);
  const label = `${String(type ?? "")} ${name}`.toLowerCase();
  if (/\b(lng|lpg|gas carrier|gas tanker)\b/.test(label)) return "lng_carrier";
  if (/\b(oil tanker|crude tanker|tanker|petroleum)\b/.test(label)) return "oil_tanker";
  if (/\b(container|containership|boxship)\b/.test(label)) return "container";
  if (/\b(cargo|bulk carrier|freighter)\b/.test(label)) return "cargo";
  if (/\b(passenger|ferry|cruise)\b/.test(label)) return "passenger";
  if (/\b(fishing|fish)\b/.test(label)) return "fishing";
  if (/\b(military|warship|frigate|destroyer|corvette|patrol|navy|iral)\b/.test(label)) return "military";
  if (n >= 80 && n <= 89) return "oil_tanker";
  if (n >= 70 && n <= 79) return /container|containership/.test(label) ? "container" : "cargo";
  if (n >= 60 && n <= 69) return "passenger";
  if (n === 30) return "fishing";
  return "other";
}
