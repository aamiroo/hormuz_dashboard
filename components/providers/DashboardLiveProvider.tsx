"use client";

import { createContext, useContext, useEffect, useMemo, useRef, useState } from "react";
import type { DashboardMessage, DashboardSnapshot, KpiMetric, NewsItem, PricePoint, RegionEvent, RiskPoint, RiskSnapshot, SystemStatus, VesselCollection } from "@/lib/types";

interface LiveContextValue {
  snapshot: DashboardSnapshot;
  connected: boolean;
  hasSnapshot: boolean;
  send: (msg: Record<string, unknown>) => void;
}

interface MarketContextValue {
  kpis: KpiMetric[];
  priceSeries: PricePoint[];
  generatedAt: string;
  marketStatus: SystemStatus["market"];
  connected: boolean;
  hasSnapshot: boolean;
}

interface NewsContextValue {
  news: NewsItem[];
  generatedAt: string;
  newsStatus: SystemStatus["news"];
  connected: boolean;
  hasSnapshot: boolean;
}

interface RiskContextValue {
  risk: RiskSnapshot;
  riskHistory: RiskPoint[];
  riskStatus: SystemStatus["risk"];
  connected: boolean;
  hasSnapshot: boolean;
}

interface VesselsContextValue {
  vessels: VesselCollection;
  events: RegionEvent[];
  generatedAt: string;
  aisStatus: SystemStatus["ais"];
  connected: boolean;
  hasSnapshot: boolean;
}

interface StatusContextValue {
  status: SystemStatus;
  connected: boolean;
  hasSnapshot: boolean;
}

interface ConnectionContextValue {
  connected: boolean;
  hasSnapshot: boolean;
  send: (msg: Record<string, unknown>) => void;
}

const initialSnapshot: DashboardSnapshot = {
  kpis: [],
  priceSeries: [],
  vessels: { type: "FeatureCollection", features: [], meta: { count: 0, updatedAt: new Date(0).toISOString(), source: "cache" } },
  events: [],
  news: [],
  risk: { score: 0, level: "LOW", updatedAt: new Date(0).toISOString(), contributors: [] },
  riskHistory: [],
  status: { market: "OFFLINE", ais: "OFFLINE", news: "OFFLINE", websocket: "DISCONNECTED", risk: "OFFLINE", updatedAt: new Date(0).toISOString() },
  generatedAt: new Date(0).toISOString(),
};

const initialConnection: ConnectionContextValue = { connected: false, hasSnapshot: false, send: () => {} };
const initialMarket: MarketContextValue = { kpis: initialSnapshot.kpis, priceSeries: initialSnapshot.priceSeries, generatedAt: initialSnapshot.generatedAt, marketStatus: initialSnapshot.status.market, connected: false, hasSnapshot: false };
const initialNews: NewsContextValue = { news: initialSnapshot.news, generatedAt: initialSnapshot.generatedAt, newsStatus: initialSnapshot.status.news, connected: false, hasSnapshot: false };
const initialRisk: RiskContextValue = { risk: initialSnapshot.risk, riskHistory: initialSnapshot.riskHistory, riskStatus: initialSnapshot.status.risk, connected: false, hasSnapshot: false };
const initialVessels: VesselsContextValue = { vessels: initialSnapshot.vessels, events: initialSnapshot.events, generatedAt: initialSnapshot.generatedAt, aisStatus: initialSnapshot.status.ais, connected: false, hasSnapshot: false };
const initialStatus: StatusContextValue = { status: initialSnapshot.status, connected: false, hasSnapshot: false };

const LiveContext = createContext<LiveContextValue>({ snapshot: initialSnapshot, connected: false, hasSnapshot: false, send: () => {} });
const ConnectionContext = createContext<ConnectionContextValue>(initialConnection);
const MarketContext = createContext<MarketContextValue>(initialMarket);
const NewsContext = createContext<NewsContextValue>(initialNews);
const RiskContext = createContext<RiskContextValue>(initialRisk);
const VesselsContext = createContext<VesselsContextValue>(initialVessels);
const StatusContext = createContext<StatusContextValue>(initialStatus);

export function DashboardLiveProvider({ children }: { children: React.ReactNode }) {
  const [snapshot, setSnapshot] = useState<DashboardSnapshot>(initialSnapshot);
  const [connected, setConnected] = useState(false);
  const [hasSnapshot, setHasSnapshot] = useState(false);
  const socketRef = useRef<WebSocket | null>(null);
  const reconnectRef = useRef<number>(1000);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    let stopped = false;

    const connect = () => {
      if (stopped) return;
      const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
      const socket = new WebSocket(`${protocol}//${window.location.host}/ws/dashboard`);
      socketRef.current = socket;

      socket.onopen = () => {
        console.log("[WS-PIPELINE] client_ws_connected");
        setConnected(true);
        reconnectRef.current = 1000;
      };

      socket.onmessage = (event) => {
        try {
          const message = JSON.parse(event.data) as DashboardMessage;
          setHasSnapshot(true);
          setSnapshot((current) => {
            switch (message.type) {
              case "snapshot":
                return { ...message.data, status: { ...message.data.status, websocket: "CONNECTED" } };
              case "price.update":
                return { ...current, kpis: message.data.kpis, priceSeries: message.data.priceSeries, generatedAt: new Date().toISOString() };
              case "vessels.update":
                console.log(`[WS-PIPELINE] message received: ${message.data.features.length} vessels (count=${message.data.meta.count})`);
                if (message.data.features.length > 0) {
                  const fv = message.data.features[0]!;
                  console.log(`[WS-PIPELINE] parsed vessels: MMSI=${fv.properties.mmsi} lat=${fv.geometry.coordinates[1]} lon=${fv.geometry.coordinates[0]} type=${fv.properties.vesselType}`);
                }
                return { ...current, vessels: message.data, generatedAt: new Date().toISOString() };
              case "news.new":
                return { ...current, news: message.data, generatedAt: new Date().toISOString() };
              case "risk.update":
                return { ...current, risk: message.data.risk, riskHistory: message.data.history ?? current.riskHistory, generatedAt: new Date().toISOString() };
              case "status.update":
                return { ...current, status: { ...message.data, websocket: "CONNECTED" }, generatedAt: new Date().toISOString() };
              case "event.new":
                return { ...current, events: message.data, generatedAt: new Date().toISOString() };
              default:
                return current;
            }
          });
        } catch {
          // Ignore malformed messages so one bad packet cannot crash the dashboard.
        }
      };

      socket.onerror = () => socket.close();
      socket.onclose = () => {
        if (socketRef.current === socket) socketRef.current = null;
        setConnected(false);
        setSnapshot((current) => ({ ...current, status: { ...current.status, websocket: "RECONNECTING" } }));
        if (!stopped) {
          timerRef.current = window.setTimeout(connect, reconnectRef.current);
          reconnectRef.current = Math.min(30_000, reconnectRef.current * 2);
        }
      };
    };

    connect();
    return () => {
      stopped = true;
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
      socketRef.current?.close();
      socketRef.current = null;
    };
  }, []);

  const send = useMemo(() => {
    return (msg: Record<string, unknown>) => {
      const s = socketRef.current;
      if (s && s.readyState === WebSocket.OPEN) s.send(JSON.stringify(msg));
    };
  }, []);

  const value = useMemo(() => ({ snapshot, connected, hasSnapshot, send }), [snapshot, connected, hasSnapshot, send]);
  const connectionValue = useMemo(() => ({ connected, hasSnapshot, send }), [connected, hasSnapshot, send]);
  const marketValue = useMemo(() => ({ kpis: snapshot.kpis, priceSeries: snapshot.priceSeries, generatedAt: snapshot.generatedAt, marketStatus: snapshot.status.market, connected, hasSnapshot }), [snapshot.kpis, snapshot.priceSeries, snapshot.generatedAt, snapshot.status.market, connected, hasSnapshot]);
  const newsValue = useMemo(() => ({ news: snapshot.news, generatedAt: snapshot.generatedAt, newsStatus: snapshot.status.news, connected, hasSnapshot }), [snapshot.news, snapshot.generatedAt, snapshot.status.news, connected, hasSnapshot]);
  const riskValue = useMemo(() => ({ risk: snapshot.risk, riskHistory: snapshot.riskHistory, riskStatus: snapshot.status.risk, connected, hasSnapshot }), [snapshot.risk, snapshot.riskHistory, snapshot.status.risk, connected, hasSnapshot]);
  const vesselsValue = useMemo(() => ({ vessels: snapshot.vessels, events: snapshot.events, generatedAt: snapshot.generatedAt, aisStatus: snapshot.status.ais, connected, hasSnapshot }), [snapshot.vessels, snapshot.events, snapshot.generatedAt, snapshot.status.ais, connected, hasSnapshot]);
  const statusValue = useMemo(() => ({ status: snapshot.status, connected, hasSnapshot }), [snapshot.status, connected, hasSnapshot]);

  return (
    <ConnectionContext.Provider value={connectionValue}>
      <MarketContext.Provider value={marketValue}>
        <NewsContext.Provider value={newsValue}>
          <RiskContext.Provider value={riskValue}>
            <VesselsContext.Provider value={vesselsValue}>
              <StatusContext.Provider value={statusValue}>
                <LiveContext.Provider value={value}>{children}</LiveContext.Provider>
              </StatusContext.Provider>
            </VesselsContext.Provider>
          </RiskContext.Provider>
        </NewsContext.Provider>
      </MarketContext.Provider>
    </ConnectionContext.Provider>
  );
}

export function useDashboardLive() {
  return useContext(LiveContext);
}

export function useDashboardConnection() {
  return useContext(ConnectionContext);
}

export function useDashboardMarket() {
  return useContext(MarketContext);
}

export function useDashboardNews() {
  return useContext(NewsContext);
}

export function useDashboardRisk() {
  return useContext(RiskContext);
}

export function useDashboardVessels() {
  return useContext(VesselsContext);
}

export function useDashboardStatus() {
  return useContext(StatusContext);
}
