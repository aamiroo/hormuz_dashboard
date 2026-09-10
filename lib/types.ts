export type ChangeDirection = "up" | "down" | "flat";

export type KpiMetricId =
  | "brent"
  | "gold"
  | "gold_18k"
  | "usd_irr"
  | "usdt_irt"
  | "dxy"
  | "hormuz_traffic";

export interface KpiMetric {
  id: KpiMetricId;
  labelFa: string;
  value: number;
  unit: string;
  changePct: number;
  direction: ChangeDirection;
  updatedAt: string;
  sparkline?: number[];
  source?: string;
  bestAsk?: number;
  bestBid?: number;
}

export type VesselType = "oil_tanker" | "lng_carrier" | "cargo" | "container" | "passenger" | "fishing" | "military" | "other";

export interface VesselFeature {
  type: "Feature";
  geometry: { type: "Point"; coordinates: [number, number] };
  properties: {
    mmsi: string;
    imo?: string;
    name: string;
    vesselType: VesselType;
    speedKnots: number;
    headingDeg: number;
    courseDeg?: number;
    flag?: string;
    destination?: string;
    eta?: string;
    updatedAt?: string;
  };
}

export interface VesselCollection {
  type: "FeatureCollection";
  features: VesselFeature[];
  meta: { count: number; updatedAt: string; source: "aisstream" | "cache" };
}

export type EventSeverity = "info" | "warning" | "critical";

export interface RegionEvent {
  id: string;
  titleFa: string;
  severity: EventSeverity;
  lon: number;
  lat: number;
  occurredAt: string;
  source?: string;
}

export interface PricePoint {
  t: string;
  brent: number;
  gold: number;
  usdIrr: number;
  dxy: number;
}

export interface NewsItem {
  id: string;
  titleFa: string;
  titleEn?: string;
  lang?: "fa" | "en";
  sourceFa: string;
  url: string;
  publishedAt: string;
  category?: "Geopolitics" | "Energy" | "Shipping" | "Security" | "Markets" | "Hormuz";
  importance?: "low" | "medium" | "high" | "critical";
  isOfficialQuote?: boolean;
}

export interface MediaItem {
  id: string;
  kind: "photo" | "video";
  captionFa: string;
  thumbnailUrl: string;
  durationLabel?: string;
}

export interface DataEnvelope<T> {
  data: T;
  stale: boolean;
  source: "live" | "cache" | "mock";
  fetchedAt: string;
  error?: string;
}

export interface RiskContributor {
  label: string;
  score: number;
}

export interface RiskSnapshot {
  score: number;
  level: "LOW" | "MODERATE" | "ELEVATED" | "HIGH" | "CRITICAL";
  updatedAt: string;
  contributors: RiskContributor[];
}

export interface SystemStatus {
  market: "LIVE" | "DEGRADED" | "OFFLINE";
  ais: "LIVE" | "DEGRADED" | "OFFLINE";
  news: "LIVE" | "DEGRADED" | "OFFLINE";
  websocket: "CONNECTED" | "RECONNECTING" | "DISCONNECTED";
  risk: "LIVE" | "DEGRADED" | "OFFLINE";
  updatedAt: string;
}

export interface RiskPoint {
  t: string;
  score: number;
}

export interface DashboardSnapshot {
  kpis: KpiMetric[];
  priceSeries: PricePoint[];
  vessels: VesselCollection;
  events: RegionEvent[];
  news: NewsItem[];
  risk: RiskSnapshot;
  riskHistory: RiskPoint[];
  status: SystemStatus;
  generatedAt: string;
}

export type DashboardMessage =
  | { type: "snapshot"; data: DashboardSnapshot }
  | { type: "price.update"; data: { kpis: KpiMetric[]; priceSeries: PricePoint[] } }
  | { type: "vessels.update"; data: VesselCollection }
  | { type: "event.new"; data: RegionEvent[] }
  | { type: "news.new"; data: NewsItem[] }
  | { type: "risk.update"; data: { risk: RiskSnapshot; history: RiskPoint[] } }
  | { type: "status.update"; data: SystemStatus };
