import type {
  DashboardMessage,
  DashboardSnapshot,
  KpiMetric,
  NewsItem,
  PricePoint,
  RegionEvent,
  RiskPoint,
  RiskSnapshot,
  SystemStatus,
  VesselCollection,
} from "./types";

interface Store {
  snapshot: DashboardSnapshot;
  clients: Set<{ send: (payload: string) => void; readyState: number }>;
}

const initialSnapshot = (): DashboardSnapshot => ({
  kpis: [],
  priceSeries: [],
  vessels: { type: "FeatureCollection", features: [], meta: { count: 0, updatedAt: new Date(0).toISOString(), source: "cache" } },
  events: [],
  news: [],
  risk: { score: 0, level: "LOW", updatedAt: new Date(0).toISOString(), contributors: [] },
  riskHistory: [],
  status: { market: "OFFLINE", ais: "OFFLINE", news: "OFFLINE", websocket: "DISCONNECTED", risk: "OFFLINE", updatedAt: new Date(0).toISOString() },
  generatedAt: new Date(0).toISOString(),
});

const globalStore = globalThis as typeof globalThis & { __HORMUZ_DASHBOARD_STORE__?: Store };
const store: Store = globalStore.__HORMUZ_DASHBOARD_STORE__ ?? {
  snapshot: initialSnapshot(),
  clients: new Set(),
};
globalStore.__HORMUZ_DASHBOARD_STORE__ = store;

export function getDashboardSnapshot() { return store.snapshot; }

export function updateDashboard(partial: Partial<DashboardSnapshot>) {
  store.snapshot = { ...store.snapshot, ...partial, generatedAt: new Date().toISOString() };
}

export function updateKpis(kpis: KpiMetric[], priceSeries: PricePoint[]) {
  updateDashboard({ kpis, priceSeries });
  broadcast({ type: "price.update", data: { kpis, priceSeries } });
}

export function updateVessels(vessels: VesselCollection) {
  updateDashboard({ vessels });
  broadcast({ type: "vessels.update", data: vessels });
}

export function updateEvents(events: RegionEvent[]) {
  updateDashboard({ events });
  broadcast({ type: "event.new", data: events });
}

export function updateNews(news: NewsItem[]) {
  updateDashboard({ news });
  broadcast({ type: "news.new", data: news });
}

const MAX_RISK_HISTORY = 200;

export function updateRisk(risk: RiskSnapshot) {
  const point: RiskPoint = { t: risk.updatedAt, score: risk.score };
  const history = [...store.snapshot.riskHistory, point].slice(-MAX_RISK_HISTORY);
  store.snapshot = { ...store.snapshot, risk, riskHistory: history, generatedAt: new Date().toISOString() };
  broadcast({ type: "risk.update", data: { risk, history } } as DashboardMessage);
}

export function updateStatus(status: SystemStatus) {
  updateDashboard({ status });
  broadcast({ type: "status.update", data: status });
}

export function addClient(client: { send: (payload: string) => void; readyState: number }) { store.clients.add(client); }
export function removeClient(client: { send: (payload: string) => void; readyState: number }) { store.clients.delete(client); }

export function sendSnapshot(client: { send: (payload: string) => void }) {
  try { client.send(JSON.stringify({ type: "snapshot", data: store.snapshot } satisfies DashboardMessage)); } catch { /* client may have disconnected */ }
}

function broadcast(message: DashboardMessage) {
  let payload: string;
  try {
    payload = JSON.stringify(message);
  } catch {
    console.error("[WS-BROADCAST] Failed to serialize message:", message?.type);
    return;
  }
  for (const client of store.clients) {
    if (client.readyState === 1) {
      try { client.send(payload); } catch {
        // Client send failed — remove dead client to prevent repeated failures.
        store.clients.delete(client);
      }
    } else if (client.readyState !== 1) {
      // Clean up clients in non-OPEN state.
      store.clients.delete(client);
    }
  }
}
