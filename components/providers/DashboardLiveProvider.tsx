"use client";

import { createContext, useContext, useEffect, useMemo, useRef, useState } from "react";
import type { DashboardMessage, DashboardSnapshot } from "@/lib/types";

interface LiveContextValue {
  snapshot: DashboardSnapshot;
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

const LiveContext = createContext<LiveContextValue>({ snapshot: initialSnapshot, connected: false, hasSnapshot: false, send: () => {} });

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
  return <LiveContext.Provider value={value}>{children}</LiveContext.Provider>;
}

export function useDashboardLive() {
  return useContext(LiveContext);
}
