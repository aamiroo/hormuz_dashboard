import fs from "node:fs";
import nodePath from "node:path";
import { fileURLToPath } from "node:url";
import http from "node:http";
import crypto from "node:crypto";
import next from "next";
import { WebSocket as WsWebSocket } from "ws";
import { calculateRisk } from "./lib/risk-engine.ts";
import {
  fetchMarketData,
  fetchNews,
  normalizeAisPosition,
  buildTrafficKpi,
} from "./lib/live-providers.ts";
import {
  addClient,
  getDashboardSnapshot,
  removeClient,
  sendSnapshot,
  updateEvents,
  updateKpis,
  updateNews,
  updateRisk,
  updateStatus,
  updateVessels,
} from "./lib/live-store.ts";
import type { KpiMetric, NewsItem, PricePoint, RegionEvent, VesselFeature } from "./lib/types.ts";
import type { Duplex } from "node:stream";

const dev = process.env.NODE_ENV !== "production";
const hostname = process.env.BIND_HOST ?? "0.0.0.0";
const port = Number(process.env.PORT ?? 3000);
const app = next({ dev, hostname, port });
const handle = app.getRequestHandler();

interface SocketClient {
  socket: Duplex;
  /** Live — reflects actual socket state, never stale. */
  get readyState(): number;
  send: (payload: string) => void;
  /** Accumulated bytes from TCP that haven't formed a complete WS frame yet. */
  recvBuf: Buffer;
  /** Op-code of the in-progress fragmented message (0 = none). */
  fragOpcode: number;
  /** Payload accumulated for a fragmented message across frames. */
  fragPayload: Buffer;
  /** Epoch-ms of last bbox update from this client (rate-limit). */
  lastBboxAt: number;
}

// ── WebSocket protocol limits ──────────────────────────────────────────
const MAX_WS_FRAME_SIZE = 1 << 20; // 1 MiB max unfragmented message
const WS_PING_INTERVAL_MS = 30_000;
// ── AIS bbox limits ────────────────────────────────────────────────────
const AIS_BBOX_MIN_MOVEMENT = 0.5;   // degrees
const AIS_BBOX_MIN_INTERVAL_MS = 2000; // per-client cooldown
const AIS_BBOX_MAX_AREA = 4000;       // square degrees (~60°×60°)

const clients = new Set<SocketClient>();
const WS_OPEN = 1;
let aisReconnectDelay = 1000;
const vessels = new Map<string, VesselFeature>();
let currentAisWs: InstanceType<typeof WsWebSocket> | null = null;
let currentAisBbox: [[number, number], [number, number]] | null = null;

function handleBboxUpdate(bbox: [[number, number], [number, number]], client?: SocketClient) {
  if (!Array.isArray(bbox) || bbox.length !== 2) return;
  const [[s, w], [n, e]] = bbox;
  if ([s, w, n, e].some((v) => typeof v !== "number" || !Number.isFinite(v))) return;

  // Coordinate bounds: lat ∈ [-90,90], lon ∈ [-180,180]
  if (s < -90 || s > 90 || n < -90 || n > 90) return;
  if (w < -180 || w > 180 || e < -180 || e > 180) return;

  // Logical ordering: south < north, west < east
  if (s >= n || w >= e) return;

  // Max bbox area (square degrees)
  const area = (n - s) * (e - w);
  if (area > AIS_BBOX_MAX_AREA) {
    console.warn(`[AIS-PIPELINE] bbox_rejected: area ${area.toFixed(1)} exceeds max ${AIS_BBOX_MAX_AREA}`);
    return;
  }

  // Per-client rate limit (cooldown between bbox changes)
  if (client) {
    const now = Date.now();
    if (now - client.lastBboxAt < AIS_BBOX_MIN_INTERVAL_MS) return;
    client.lastBboxAt = now;
  }

  if (currentAisBbox) {
    const [[cs, cw], [cn, ce]] = currentAisBbox;
    const moved = Math.abs(s - cs) > AIS_BBOX_MIN_MOVEMENT || Math.abs(n - cn) > AIS_BBOX_MIN_MOVEMENT || Math.abs(w - cw) > AIS_BBOX_MIN_MOVEMENT || Math.abs(e - ce) > AIS_BBOX_MIN_MOVEMENT;
    if (!moved) {
      console.log(`[AIS-PIPELINE] Bbox unchanged (<${AIS_BBOX_MIN_MOVEMENT}°), skipping reconnect`);
      return;
    }
  }
  console.log(`[AIS-PIPELINE] bbox_change: [${s.toFixed(2)},${w.toFixed(2)}]→[${n.toFixed(2)},${e.toFixed(2)}] area=${area.toFixed(1)}°² — reconnecting AISStream (keeping ${vessels.size} existing vessels)`);
  currentAisBbox = [[s, w], [n, e]];
  // Keep existing vessels — they'll go stale naturally via VESSEL_STALE_MS (10 min)
  // Only close/reconnect the AISStream subscription to the new bbox
  try { currentAisWs?.close(); } catch { /* ignore */ }
  currentAisWs = null;
  aisReconnectDelay = 1000;
  connectAis();
  // Broadcast current vessels so client isn't left with stale view
  broadcastVessels();
}

function wsAccept(key: string) {
  return crypto.createHash("sha1").update(`${key}258EAFA5-E914-47DA-95CA-C5AB0DC85B11`).digest("base64");
}

function encodeFrame(payload: string) {
  const body = Buffer.from(payload);
  let header: Buffer;
  if (body.length < 126) {
    header = Buffer.from([0x81, body.length]);
  } else if (body.length < 65536) {
    header = Buffer.alloc(4);
    header[0] = 0x81;
    header[1] = 126;
    header.writeUInt16BE(body.length, 2);
  } else {
    header = Buffer.alloc(10);
    header[0] = 0x81;
    header[1] = 127;
    header.writeBigUInt64BE(BigInt(body.length), 2);
  }
  return Buffer.concat([header, body]);
}

function attachWebSocket(socket: Duplex) {
  const client: SocketClient = {
    socket,
    // net.Socket.readyState returns string/undefined — normalize to numeric
    // WebSocket.readyState convention: 0=CONNECTING, 1=OPEN, 2=CLOSING, 3=CLOSED
    get readyState() { return socket.destroyed ? 3 : 1; },
    send: (payload) => {
      if (socket.destroyed) return;
      try { socket.write(encodeFrame(payload)); } catch { socket.destroy(); }
    },
    recvBuf: Buffer.alloc(0),
    fragOpcode: 0,
    fragPayload: Buffer.alloc(0),
    lastBboxAt: 0,
  };
  clients.add(client);
  addClient(client);
  sendSnapshot(client);
  updateStatus({ ...getDashboardSnapshot().status, websocket: "CONNECTED", updatedAt: new Date().toISOString() });

  // ── Keepalive: send a WebSocket ping every 30 s. If the socket is dead
  //    the write will throw and destroy it, triggering the "close" handler.
  const pingTimer = setInterval(() => {
    if (socket.destroyed) { clearInterval(pingTimer); return; }
    try { socket.write(Buffer.from([0x89, 0x00])); } catch { socket.destroy(); }
  }, WS_PING_INTERVAL_MS);

  socket.on("data", (chunk: Buffer) => {
    // Accumulate into recvBuf so partial TCP reads are handled correctly.
    client.recvBuf = client.recvBuf.length > 0
      ? Buffer.concat([client.recvBuf, chunk])
      : chunk;

    // Safety: if accumulated buffer exceeds the max message size, abort.
    if (client.recvBuf.length > MAX_WS_FRAME_SIZE * 4) {
      console.warn("[WS] recv_buffer_overflow — dropping client");
      socket.destroy();
      return;
    }

    processFrames(client, pingTimer);
  });

  socket.on("close", () => {
    clearInterval(pingTimer);
    clients.delete(client);
    removeClient(client);
    if (clients.size === 0) {
      updateStatus({ ...getDashboardSnapshot().status, websocket: "DISCONNECTED", updatedAt: new Date().toISOString() });
    }
  });
  socket.on("error", () => { clearInterval(pingTimer); socket.destroy(); });
}

/** Parse one or more complete frames from client.recvBuf. */
function processFrames(client: SocketClient, pingTimer: ReturnType<typeof setInterval>) {
  const { socket } = client;
  let off = 0;
  const buf = client.recvBuf;

  while (off + 2 <= buf.length) {
    const first = buf[off]!;
    const second = buf[off + 1]!;
    const opcode = first & 0x0f;
    const fin = Boolean(first & 0x80);
    const masked = Boolean(second & 0x80);
    let length = second & 0x7f;
    off += 2;

    if (length === 126) {
      if (off + 2 > buf.length) { client.recvBuf = buf.subarray(off); return; }
      length = buf.readUInt16BE(off);
      off += 2;
    } else if (length === 127) {
      if (off + 8 > buf.length) { client.recvBuf = buf.subarray(off); return; }
      const long = Number(buf.readBigUInt64BE(off));
      if (!Number.isSafeInteger(long) || long > MAX_WS_FRAME_SIZE) {
        console.warn("[WS] frame_too_large — destroying client");
        socket.destroy();
        return;
      }
      length = long;
      off += 8;
    }

    // Not enough bytes for mask + payload yet — save remainder.
    const need = (masked ? 4 : 0) + length;
    if (off + need > buf.length) { client.recvBuf = buf.subarray(off - 2); return; }

    const maskKey = masked ? buf.subarray(off, off + 4) : null;
    if (masked) off += 4;

    // Unmask payload
    const payload = Buffer.alloc(length);
    const raw = buf.subarray(off, off + length);
    if (maskKey) {
      for (let i = 0; i < length; i++) payload[i] = raw[i]! ^ maskKey[i & 3]!;
    } else {
      raw.copy(payload);
    }
    off += length;

    // ── Control frames (opcodes ≥ 0x8 are always single-frame, FIN must be set) ──

    // Close
    if (opcode === 0x8) {
      clearInterval(pingTimer);
      socket.end();
      return;
    }

    // Ping → respond with Pong (echo payload)
    if (opcode === 0x9) {
      const pong = Buffer.alloc(2 + length);
      pong[0] = 0x8a; // FIN + Pong
      pong[1] = length;
      payload.copy(pong, 2);
      try { socket.write(pong); } catch { socket.destroy(); return; }
      continue;
    }

    // Pong — ignore (unsolicited or response to our ping)
    if (opcode === 0xa) continue;

    // ── Data frames ──

    // Continuation frame (opcode 0x0)
    if (opcode === 0x0) {
      if (client.fragOpcode === 0) {
        // No in-progress fragmented message — protocol error, ignore.
        continue;
      }
      client.fragPayload = Buffer.concat([client.fragPayload, payload]);
      if (!fin) continue; // more fragments coming
      // Final fragment — deliver the assembled message
      deliverMessage(client, client.fragOpcode, client.fragPayload);
      client.fragOpcode = 0;
      client.fragPayload = Buffer.alloc(0);
      continue;
    }

    // Text/Binary (opcode 0x1 or 0x2)
    if (opcode === 0x1 || opcode === 0x2) {
      if (!fin) {
        // Start of a fragmented message
        client.fragOpcode = opcode;
        client.fragPayload = payload;
        continue;
      }
      // Unfragmented complete frame
      deliverMessage(client, opcode, payload);
      continue;
    }

    // Unknown opcode — ignore (be permissive)
  }

  // Save any trailing bytes that didn't form a complete frame header.
  client.recvBuf = off < buf.length ? buf.subarray(off) : Buffer.alloc(0);
}

function deliverMessage(client: SocketClient, opcode: number, payload: Buffer) {
  if (opcode !== 0x1) return; // we only handle text frames from clients

  try {
    const msg = JSON.parse(payload.toString("utf-8"));
    if (msg?.type === "ais.bbox" && Array.isArray(msg.bbox)) {
      console.log(`[AIS-PIPELINE] client_sent_bbox: ${JSON.stringify(msg.bbox)}`);
      handleBboxUpdate(msg.bbox, client);
    }
  } catch { /* ignore malformed — never crash */ }
}

function startWebSocketServer(server: http.Server) {
  server.on("upgrade", (request, socket) => {
    try {
      if (request.url !== "/ws/dashboard") {
        socket.destroy();
        return;
      }
      const key = request.headers["sec-websocket-key"];
      if (!key || Array.isArray(key)) {
        socket.destroy();
        return;
      }
      const response = [
        "HTTP/1.1 101 Switching Protocols",
        "Upgrade: websocket",
        "Connection: Upgrade",
        `Sec-WebSocket-Accept: ${wsAccept(key)}`,
        "\r\n",
      ].join("\r\n");
      socket.write(response);
      attachWebSocket(socket);
    } catch { try { socket.destroy(); } catch {} }
  });
}

function syncTrafficKpi(count: number) {
  try {
    const snap = getDashboardSnapshot();
    const previous = snap.kpis.find((k) => k.id === "hormuz_traffic");
    const traffic = buildTrafficKpi(count, previous?.value);
    const kpis = snap.kpis.some((k) => k.id === "hormuz_traffic")
      ? snap.kpis.map((k) => (k.id === "hormuz_traffic" ? traffic : k))
      : [...snap.kpis, traffic];
    updateKpis(kpis, snap.priceSeries);
  } catch { /* non-critical */ }
}

process.on("uncaughtException", (err) => {
  console.error("[FATAL] uncaughtException:", err?.stack ?? err?.message ?? err);
  // Don't exit — process may still be usable. The try/catch guards on
  // broadcast, WebSocket writes, and refresh loops prevent most cascading damage.
});
process.on("unhandledRejection", (reason) => {
  console.error("[FATAL] unhandledRejection:", reason instanceof Error ? reason.stack ?? reason.message : reason);
});

const VESSEL_BROADCAST_INTERVAL_MS = 1_000;
const VESSEL_STALE_MS = 10 * 60 * 1000; // 10 min
let lastVesselBroadcast = 0;
let vesselBroadcastPending = false;

function scheduleVesselBroadcast() {
  const now = Date.now();
  if (now - lastVesselBroadcast >= VESSEL_BROADCAST_INTERVAL_MS) {
    lastVesselBroadcast = now;
    broadcastVessels();
  } else if (!vesselBroadcastPending) {
    vesselBroadcastPending = true;
    setTimeout(() => {
      vesselBroadcastPending = false;
      lastVesselBroadcast = Date.now();
      broadcastVessels();
    }, VESSEL_BROADCAST_INTERVAL_MS - (now - lastVesselBroadcast));
  }
}

function broadcastVessels() {
  try {
    // Evict stale vessels (no update in 10 min)
    const now = Date.now();
    let staleCount = 0;
    for (const [mmsi, v] of vessels) {
      const ts = new Date(v.properties.updatedAt ?? 0).getTime();
      if (now - ts > VESSEL_STALE_MS) { vessels.delete(mmsi); staleCount++; }
    }
    if (staleCount > 0) console.log(`[AIS-PIPELINE] stale_evicted=${staleCount}`);
    // Always broadcast — even when empty, so clients don't hold stale mock remnants.
    // The vessels map is only populated by live AIS data (no mock seeding).
    const collection = {
      type: "FeatureCollection" as const,
      features: [...vessels.values()],
      meta: { count: vessels.size, updatedAt: new Date().toISOString(), source: "aisstream" as const },
    };
    console.log(`[AIS-PIPELINE] broadcast: vessels_map=${vessels.size} features=${collection.features.length} clients=${clients.size}`);
    updateVessels(collection);
    syncTrafficKpi(collection.meta.count);
    const risk = calculateRisk({ kpis: getDashboardSnapshot().kpis, vessels: collection, news: getDashboardSnapshot().news });
    updateRisk(risk);
  } catch (err) { console.error("[AIS-PIPELINE] broadcast error:", err instanceof Error ? err.message : err); }
}

function connectAis() {
  const apiKey = process.env.AISSTREAM_API_KEY;
  if (!apiKey) {
    console.warn("[AIS-PIPELINE] No AISSTREAM_API_KEY – AIS ingest disabled.");
    updateStatus({ ...getDashboardSnapshot().status, ais: "OFFLINE", updatedAt: new Date().toISOString() });
    return;
  }
  if (!currentAisBbox) {
    console.log("[AIS-PIPELINE] No bbox yet – waiting for client to send viewport.");
    return;
  }

  const bbox = currentAisBbox;
  console.log(`[AIS-PIPELINE] connect: bbox=${JSON.stringify(bbox)} key=${apiKey.slice(0, 6)}…`);
  let firstVesselTimer: ReturnType<typeof setTimeout> | undefined;
  let messageCount = 0;
  let receivedCount = 0;
  let normalizedCount = 0;
  const ws = new WsWebSocket("wss://stream.aisstream.io/v0/stream", { perMessageDeflate: true });
  currentAisWs = ws;

  ws.on("open", () => {
    aisReconnectDelay = 1000;
    messageCount = 0;
    receivedCount = 0;
    normalizedCount = 0;
    console.log("[AIS-PIPELINE] ais_ws_open – subscribing", JSON.stringify(bbox));
    ws.send(JSON.stringify({
      APIKey: apiKey,
      BoundingBoxes: [bbox],
      FilterMessageTypes: ["PositionReport", "ShipStaticData"],
    }));
    firstVesselTimer = setTimeout(() => {
      if (vessels.size === 0) {
        console.warn("[AIS-PIPELINE] ⚠ No vessels in 20s. AISStream likely has no receiver coverage for this bbox. This is a coverage limitation, not a code error.");
      }
    }, 20_000);
  });

  ws.on("message", (data) => {
    try {
      const raw = data.toString("utf-8");
      const message = JSON.parse(raw);
      messageCount++;
      if (message?.MessageType === "SubscriptionConfirmation") {
        console.log("[AIS-PIPELINE] subscription_confirmed – compression:", message?.Message?.CompressionEnabled);
        return;
      }
      receivedCount++;
      if (receivedCount <= 3) console.log(`[AIS-PIPELINE] ais_received #${receivedCount}: type=${message?.MessageType}`);
      const mmsi = message?.Message?.PositionReport?.UserID ?? message?.Message?.ShipStaticData?.UserID;
      if (mmsi == null) return;
      const key = String(mmsi);
      if (message.MessageType === "PositionReport") {
        const feature = normalizeAisPosition(message, vessels.get(key));
        if (feature) {
          normalizedCount++;
          vessels.set(key, feature);
          if (vessels.size > 10000) vessels.delete(vessels.keys().next().value as string);
          if (firstVesselTimer) { clearTimeout(firstVesselTimer); firstVesselTimer = undefined; }
          if (vessels.size === 1) console.log("[AIS-PIPELINE] ✅ First vessel received – stream is live!");
          const snap = getDashboardSnapshot();
          if (snap.status.ais !== "LIVE") updateStatus({ ...snap.status, ais: "LIVE", risk: "LIVE", updatedAt: new Date().toISOString() });
          scheduleVesselBroadcast();
        } else {
          console.log(`[AIS-PIPELINE] normalize_null: MMSI=${mmsi} — position data invalid`);
        }
      } else if (message.MessageType === "ShipStaticData") {
        const previous = vessels.get(key);
        if (previous) {
          const sd = message?.Message?.ShipStaticData ?? {};
          previous.properties = {
            ...previous.properties,
            name: String(sd.Name ?? message?.MetaData?.ShipName ?? previous.properties.name).trim(),
            imo: sd.ImoNumber != null ? String(sd.ImoNumber) : previous.properties.imo,
            destination: sd.Destination ?? previous.properties.destination,
            eta: sd.Eta ?? previous.properties.eta,
          };
          scheduleVesselBroadcast();
        }
      }
      if (receivedCount % 50 === 0) {
        console.log(`[AIS-PIPELINE] stats: ais_received=${receivedCount} normalized=${normalizedCount} vessels_map=${vessels.size}`);
      }
    } catch (err) {
      if (vessels.size === 0) console.warn("[AIS-PIPELINE] frame parse error:", err instanceof Error ? err.message : err);
    }
  });

  ws.on("error", (err) => {
    console.error("[AIS-PIPELINE] ais_ws_error:", err.message);
    if (firstVesselTimer) { clearTimeout(firstVesselTimer); firstVesselTimer = undefined; }
    updateStatus({ ...getDashboardSnapshot().status, ais: "DEGRADED", updatedAt: new Date().toISOString() });
  });

  ws.on("close", (code, reason) => {
    if (firstVesselTimer) { clearTimeout(firstVesselTimer); firstVesselTimer = undefined; }
    if (currentAisWs !== ws) return;
    console.warn(`[AIS-PIPELINE] ais_ws_close code=${code} reason=${reason?.toString() || "none"} — retry in ${aisReconnectDelay}ms`);
    updateStatus({ ...getDashboardSnapshot().status, ais: "DEGRADED", updatedAt: new Date().toISOString() });
    // Circuit breaker: if we've been retrying >10 times without receiving data, stop retrying
    // until a new bbox forces a reconnect via handleBboxUpdate (which resets aisReconnectDelay).
    if (aisReconnectDelay >= 30_000 && vessels.size === 0 && receivedCount === 0) {
      console.warn("[AIS-PIPELINE] circuit_breaker: too many failed reconnects with no data — waiting for new bbox");
      updateStatus({ ...getDashboardSnapshot().status, ais: "OFFLINE", updatedAt: new Date().toISOString() });
      return;
    }
    setTimeout(connectAis, aisReconnectDelay);
    aisReconnectDelay = Math.min(30_000, aisReconnectDelay * 2);
  });
}

function startAisIngest() {
  // No mock data — vessels start empty. Real AIS positions populate the
  // vessels map only after AISStream responds to the client's viewport bbox.
  updateStatus({ ...getDashboardSnapshot().status, ais: "OFFLINE", updatedAt: new Date().toISOString() });

  const apiKey = process.env.AISSTREAM_API_KEY;
  if (!apiKey) {
    console.warn("[AIS-PIPELINE] No AISSTREAM_API_KEY – AIS ingest disabled. Live vessel data unavailable.");
    return;
  }
  // Don't connect immediately — wait for client to send its viewport bbox.
  // Hormuz/Persian Gulf has no free AISStream receiver coverage, so connecting there
  // wastes a connection. The client sends bbox on mount and on every significant pan.
  console.log("[AIS-PIPELINE] Ready – waiting for client bbox to connect AISStream");
}

const KPI_ORDER = ["brent", "gold", "gold_18k", "btc", "usdt_irt", "dxy", "hormuz_traffic"] as const;
const KPI_ORDER_INDEX = new Map<string, number>(KPI_ORDER.map((id, i) => [id, i]));

function mergeKpis(existing: KpiMetric[], incoming: KpiMetric[]): KpiMetric[] {
  const byId = new Map(existing.map((k) => [k.id, k]));
  for (const k of incoming) byId.set(k.id, k);
  return [...byId.values()].sort((a, b) => {
    const ai = KPI_ORDER_INDEX.get(a.id) ?? Number.MAX_SAFE_INTEGER;
    const bi = KPI_ORDER_INDEX.get(b.id) ?? Number.MAX_SAFE_INTEGER;
    return ai - bi;
  });
}

function mergePriceSeries(existing: PricePoint[], incoming: PricePoint[], incomingKpiIds: Set<string>): PricePoint[] {
  if (incoming.length === 0) return existing;
  if (existing.length === 0) return incoming;
  // If lengths differ or a column is missing in this partial, preserve previously known values.
  const maxLen = Math.max(existing.length, incoming.length);
  const incomingHasBtcSeries = incomingKpiIds.has("btc") && incoming.some((p) => typeof p.btc === "number" && p.btc !== 0);
  return Array.from({ length: Math.min(maxLen, 288) }, (_, i) => {
    const inc = incoming[Math.min(i, incoming.length - 1)];
    const prev = existing[Math.min(i, existing.length - 1)];
    return {
      t: inc?.t ?? prev?.t ?? new Date().toISOString(),
      brent: incomingKpiIds.has("brent") ? (inc?.brent ?? prev?.brent ?? 0) : (prev?.brent ?? inc?.brent ?? 0),
      gold: incomingKpiIds.has("gold") ? (inc?.gold ?? prev?.gold ?? 0) : (prev?.gold ?? inc?.gold ?? 0),
      btc: incomingHasBtcSeries ? (inc?.btc ?? prev?.btc ?? 0) : (prev?.btc ?? inc?.btc ?? 0),
      dxy: incomingKpiIds.has("dxy") ? (inc?.dxy ?? prev?.dxy ?? 0) : (prev?.dxy ?? inc?.dxy ?? 0),
    } satisfies PricePoint;
  });
}

async function refreshMarket(attempt = 0) {
  try {
    const startedAt = Date.now();
    console.log("[MARKET-PERF] refresh_market_start");
    const trafficCount = getDashboardSnapshot().vessels.meta.count;
    let broadcastCount = 0;

    const market = await fetchMarketData(trafficCount, (partial) => {
      const snap = getDashboardSnapshot();
      const kpis = mergeKpis(snap.kpis, partial.kpis);
      const series = mergePriceSeries(snap.priceSeries, partial.priceSeries, new Set(partial.kpis.map((k) => k.id)));
      updateKpis(kpis, series);
      broadcastCount += 1;
      console.log(`[MARKET-PERF] partial_broadcast #${broadcastCount} ${Date.now() - startedAt}ms kpis=${kpis.map((k) => k.id).join(",")}`);
      updateRisk(calculateRisk({ kpis, vessels: getDashboardSnapshot().vessels, news: getDashboardSnapshot().news }));
      const st = getDashboardSnapshot().status;
      updateStatus({ ...st, market: "LIVE", risk: "LIVE", updatedAt: new Date().toISOString() });
    });

    // Final consistency merge. Skip extra broadcast when partials already delivered.
    if (broadcastCount === 0) {
      const snap = getDashboardSnapshot();
      const kpis = mergeKpis(snap.kpis, market.kpis);
      const series = mergePriceSeries(snap.priceSeries, market.priceSeries, new Set(market.kpis.map((k) => k.id)));
      updateKpis(kpis, series);
      updateRisk(calculateRisk({ kpis, vessels: getDashboardSnapshot().vessels, news: getDashboardSnapshot().news }));
      const finalStatus = getDashboardSnapshot().status;
      updateStatus({ ...finalStatus, market: "LIVE", risk: "LIVE", updatedAt: new Date().toISOString() });
    } else {
      const st = getDashboardSnapshot().status;
      if (st.market !== "LIVE" || st.risk !== "LIVE") {
        updateStatus({ ...st, market: "LIVE", risk: "LIVE", updatedAt: new Date().toISOString() });
      }
    }
    console.log(`[MARKET-PERF] refresh_market_complete ${Date.now() - startedAt}ms broadcasts=${broadcastCount}`);
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error(`[REFRESH] market_error (attempt ${attempt + 1}):`, msg);
    if (attempt < 2) {
      // Exponential backoff: 5s, 15s
      const delay = [5_000, 15_000]![attempt]!;
      setTimeout(() => void refreshMarket(attempt + 1), delay);
      return;
    }
    updateStatus({ ...getDashboardSnapshot().status, market: "DEGRADED", risk: "DEGRADED", updatedAt: new Date().toISOString() });
  }
}

function round(n: number, dp = 4) {
  const f = 10 ** dp;
  return Math.round(n * f) / f;
}

// ── Event generation from news ──────────────────────────────────────────
// Each news item with high/critical importance in a geo-relevant category
// becomes a RegionEvent marker on the map at a random position within the
// Strait of Hormuz shipping lanes.

const EVENT_CATEGORIES: ReadonlyArray<NonNullable<NewsItem["category"]>> = [
  "Security", "Geopolitics", "Shipping", "Hormuz",
];

const EVENT_LON_RANGE: [number, number] = [55.0, 57.3];
const EVENT_LAT_RANGE: [number, number] = [25.5, 26.7];

const SEVERITY_MAP: Record<NonNullable<NewsItem["importance"]>, RegionEvent["severity"]> = {
  low: "info",
  medium: "warning",
  high: "warning",
  critical: "critical",
};

function generateEventsFromNews(news: NewsItem[]): RegionEvent[] {
  return news
    .filter(
      (n) =>
        n.importance === "critical" || n.importance === "high",
    )
    .filter((n) => EVENT_CATEGORIES.includes(n.category as NonNullable<NewsItem["category"]>))
    .slice(0, 12) // cap visible markers
    .map((n) => ({
      id: n.id,
      titleFa: n.titleFa,
      severity: SEVERITY_MAP[n.importance ?? "medium"],
      lon: round(EVENT_LON_RANGE[0] + Math.random() * (EVENT_LON_RANGE[1] - EVENT_LON_RANGE[0]), 4),
      lat: round(EVENT_LAT_RANGE[0] + Math.random() * (EVENT_LAT_RANGE[1] - EVENT_LAT_RANGE[0]), 4),
      occurredAt: n.publishedAt,
      source: n.sourceFa,
    }));
}

async function refreshNews(attempt = 0) {
  try {
    let broadcastCount = 0;
    const news = await fetchNews((partial) => {
      updateNews(partial);
      const events = generateEventsFromNews(partial);
      updateEvents(events);
      const snap = getDashboardSnapshot();
      updateRisk(calculateRisk({ kpis: snap.kpis, vessels: snap.vessels, news: partial }));
      updateStatus({ ...snap.status, news: "LIVE", updatedAt: new Date().toISOString() });
      broadcastCount += 1;
    });

    // Final consistency pass (deduped/ranked full set).
    if (broadcastCount === 0) {
      updateNews(news);
      const events = generateEventsFromNews(news);
      updateEvents(events);
      const snap = getDashboardSnapshot();
      updateRisk(calculateRisk({ kpis: snap.kpis, vessels: snap.vessels, news }));
      updateStatus({ ...snap.status, news: "LIVE", updatedAt: new Date().toISOString() });
    } else {
      // Ensure final ranked set is published (all sources settled).
      updateNews(news);
      const events = generateEventsFromNews(news);
      updateEvents(events);
      const snap = getDashboardSnapshot();
      updateRisk(calculateRisk({ kpis: snap.kpis, vessels: snap.vessels, news }));
      const st = getDashboardSnapshot().status;
      if (st.news !== "LIVE") updateStatus({ ...st, news: "LIVE", updatedAt: new Date().toISOString() });
    }
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error(`[REFRESH] news_error (attempt ${attempt + 1}):`, msg);
    if (attempt < 2) {
      const delay = [5_000, 15_000]![attempt]!;
      setTimeout(() => void refreshNews(attempt + 1), delay);
      return;
    }
    updateStatus({ ...getDashboardSnapshot().status, news: "DEGRADED", updatedAt: new Date().toISOString() });
  }
}

async function main() {
  let marketInFlight = false;
  const runMarketRefresh = async () => {
    if (marketInFlight) return;
    marketInFlight = true;
    try { await refreshMarket(); } finally { marketInFlight = false; }
  };
  let newsInFlight = false;
  const runNewsRefresh = async () => {
    if (newsInFlight) return;
    newsInFlight = true;
    try { await refreshNews(); } finally { newsInFlight = false; }
  };

  // Start initial market/news fetches early (store is initialized at module load).
  void runMarketRefresh();
  void runNewsRefresh();

  await app.prepare();
  const server = http.createServer((req, res) => {
    const path = new URL(req.url ?? "/", `http://${req.headers.host ?? "localhost"}`).pathname;
    const snapshot = getDashboardSnapshot();
    const sendJson = (payload: unknown, status = 200) => {
      const body = JSON.stringify(payload);
      res.writeHead(status, { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" });
      res.end(body);
    };

    if (path === "/api/health") {
      const status = snapshot.status;
      const services: Array<"LIVE" | "DEGRADED" | "OFFLINE"> = [status.market, status.ais, status.news, status.risk];
      const liveCount = services.filter((x) => x === "LIVE").length;
      const ok = liveCount > 0; // backward-compatible: at least one service live
      const health = liveCount === services.length ? "healthy"
        : liveCount > 0 ? "degraded"
        : "unhealthy";
      sendJson({ ok, health, services: status, updatedAt: status.updatedAt }, ok ? 200 : 503);
      return;
    }
    if (path === "/api/prices") {
      sendJson({
        kpis: { data: snapshot.kpis, stale: snapshot.status.market !== "LIVE", source: snapshot.status.market === "LIVE" ? "live" : "cache", fetchedAt: snapshot.generatedAt },
        series: { data: snapshot.priceSeries, stale: snapshot.status.market !== "LIVE", source: snapshot.status.market === "LIVE" ? "live" : "cache", fetchedAt: snapshot.generatedAt },
      });
      return;
    }
    if (path === "/api/vessels") {
      sendJson({
        vessels: { data: snapshot.vessels, stale: snapshot.status.ais !== "LIVE", source: snapshot.status.ais === "LIVE" ? "live" : "cache", fetchedAt: snapshot.vessels.meta.updatedAt },
        events: { data: snapshot.events, stale: false, source: "live", fetchedAt: snapshot.generatedAt },
      });
      return;
    }
    if (path === "/api/news") {
      sendJson({ data: snapshot.news, stale: snapshot.status.news !== "LIVE", source: snapshot.status.news === "LIVE" ? "live" : "cache", fetchedAt: snapshot.generatedAt });
      return;
    }

    // Serve maplibre-gl worker scripts so Turbopack-bundled apps can resolve them.
    // Without this, maplibre-gl falls back to "/" → HTML → MIME type error.
    const WORKER_FILES: Record<string, string> = {
      "/maplibre-gl-worker.mjs": "maplibre-gl-worker.mjs",
      "/maplibre-gl-shared.mjs": "maplibre-gl-shared.mjs",
    };
    const workerFile = WORKER_FILES[path];
    if (workerFile) {
      const distPath = nodePath.join(
        nodePath.dirname(fileURLToPath(import.meta.url)),
        "node_modules", "maplibre-gl", "dist", workerFile,
      );
      try {
        const body = fs.readFileSync(distPath);
        res.writeHead(200, {
          "content-type": "application/javascript; charset=utf-8",
          "cache-control": "public, max-age=31536000, immutable",
        });
        res.end(body);
      } catch {
        res.writeHead(404); res.end();
      }
      return;
    }

    try {
      handle(req, res).catch((err) => {
        if (!res.headersSent) {
          console.error("[HTTP] Next.js handler rejected:", err?.message ?? err);
          res.writeHead(500); res.end("Internal Server Error");
        }
      });
    } catch { /* Next.js handles its own errors */ }
  });
  startWebSocketServer(server);
  server.listen(port, hostname, () => {
    console.log(`Hormuz Dashboard: http://${hostname}:${port}`);
    console.log(`WebSocket: ws://${hostname}:${port}/ws/dashboard`);
  });

  // Start AIS ingest – connects when client sends viewport bbox.
  startAisIngest();
  setInterval(() => void runMarketRefresh(), Number(process.env.MARKET_REFRESH_MS ?? 30_000));
  setInterval(() => void runNewsRefresh(), Number(process.env.NEWS_REFRESH_MS ?? 60_000));
  setInterval(() => {
    try {
      const statusMsg = JSON.stringify({ type: "status.update", data: getDashboardSnapshot().status });
      for (const client of clients) {
        if (client.readyState === WS_OPEN) client.send(statusMsg);
      }
    } catch { /* non-critical */ }
  }, 30_000);
}

main().catch((err) => { console.error("[FATAL] main():", err?.message ?? err); process.exit(1); });
