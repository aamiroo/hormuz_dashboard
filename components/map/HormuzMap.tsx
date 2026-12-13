"use client";

import {
  useMemo,
  useRef,
  useEffect,
  useCallback,
  forwardRef,
  useImperativeHandle,
  useState,
} from "react";
import Map, {
  Source,
  Layer,
  Marker,
  Popup,
  type MapRef,
  type MapLayerMouseEvent,
} from "react-map-gl/maplibre";
import { setWorkerUrl, type GeoJSONSource } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";

// ponycall: Turbopack breaks `import.meta.url` so maplibre-gl can't auto-resolve
// its worker script → falls back to "/" → HTML → MIME type error.
// Static worker files live in public/; point maplibre at them.
setWorkerUrl("/maplibre-gl-worker.mjs");

import { useVessels } from "@/hooks/useVessels";
import { useDashboardConnection } from "@/components/providers/DashboardLiveProvider";
import { useLocale } from "@/lib/i18n";

import {
  MAP_STYLE,
  MAP_CENTER,
  MAP_DEFAULT_ZOOM,
  MAP_MIN_ZOOM,
  MAP_MAX_ZOOM,
} from "./mapStyle";

import type { RegionEvent, VesselFeature } from "@/lib/types";

import {
  AlertTriangle,
  Info,
  ShieldAlert,
  Ship,
  X,
} from "lucide-react";

import { cn } from "@/lib/utils";
import { MapControls, MapLegend } from "./MapControls";
import { SHIPPING_ROUTES, PORTS, TERMINALS, RISK_ZONES, MAP_LAYER_DEFS } from "./mapLayers";

const SEVERITY_ICON: Record<
  RegionEvent["severity"],
  React.ElementType
> = {
  info: Info,
  warning: AlertTriangle,
  critical: ShieldAlert,
};

const SEVERITY_COLOR: Record<
  RegionEvent["severity"],
  string
> = {
  info: "text-[#ff9aa2] bg-[rgba(255,77,90,0.12)] ring-[rgba(255,77,90,0.28)]",
  warning: "text-warning bg-[rgba(215,160,74,0.14)] ring-[rgba(215,160,74,0.28)]",
  critical: "text-negative bg-[rgba(255,77,90,0.16)] ring-[rgba(255,77,90,0.34)]",
};

export interface HormuzMapHandle {
  exportImage: () => string | null;
}

interface HormuzMapProps {
  events: RegionEvent[];
  className?: string;
}

export const HormuzMap = forwardRef<
  HormuzMapHandle,
  HormuzMapProps
>(function HormuzMap(
  { events, className },
  ref
) {
  const mapRef = useRef<MapRef | null>(null);

  const { data, isLoading } = useVessels();
  const { send, connected } = useDashboardConnection();
  const { locale, dir, t } = useLocale();
  const bboxSentAt = useRef(0);

  const [selectedVessel, setSelectedVessel] = useState<VesselFeature | null>(null);
  const [filter, setFilter] = useState<"all" | "tanker" | "cargo" | "passenger" | "fishing" | "military">("all");
  const [darkTheme, setDarkTheme] = useState(() => {
    if (typeof document === "undefined") return false;
    return document.documentElement.dataset.theme === "dark";
  });
  const [mapLoaded, setMapLoaded] = useState(false);
  // Overlay layers start off; the vessel base layer is always drawn.
  const [activeLayers, setActiveLayers] = useState<Record<string, boolean>>(
    () => Object.fromEntries(MAP_LAYER_DEFS.map((d) => [d.id, false])),
  );

  const toggleLayer = useCallback((id: string) => {
    setActiveLayers((prev) => ({ ...prev, [id]: !prev[id] }));
  }, []);

  useEffect(() => {
    const update = () => setDarkTheme(document.documentElement.dataset.theme === "dark");
    update();
    const observer = new MutationObserver(update);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    return () => observer.disconnect();
  }, []);

  useImperativeHandle(ref, () => ({
    exportImage: () => {
      const map = mapRef.current?.getMap();
      if (!map) return null;
      return map.getCanvas().toDataURL("image/png");
    },
  }));

  const vesselGeoJson = useMemo(() => {
    const source = data?.vessels.data ?? { type: "FeatureCollection" as const, features: [] };
    const features = filter === "all"
      ? source.features
      : source.features.filter((v) => {
          if (filter === "tanker") return v.properties.vesselType === "oil_tanker" || v.properties.vesselType === "lng_carrier";
          if (filter === "cargo") return v.properties.vesselType === "cargo" || v.properties.vesselType === "container";
          return v.properties.vesselType === filter;
        });
    return { type: "FeatureCollection" as const, features };
  }, [data, filter]);

  // Keep a ref so imperative callbacks can access latest data without stale closures
  const vesselGeoJsonRef = useRef(vesselGeoJson);
  vesselGeoJsonRef.current = vesselGeoJson;

  // ── Update vessel data on the style-defined "vessels" source ──
  useEffect(() => {
    const map = mapRef.current?.getMap();
    if (!map) return;
    const source = map.getSource("vessels") as GeoJSONSource | undefined;
    if (source) {
      source.setData(vesselGeoJson);
    }
  }, [vesselGeoJson]);

  const allFeatures = data?.vessels.data.features ?? [];
  const typeCounts = useMemo(() => ({
    all: allFeatures.length,
    tanker: allFeatures.filter((v) => v.properties.vesselType === "oil_tanker" || v.properties.vesselType === "lng_carrier").length,
    cargo: allFeatures.filter((v) => v.properties.vesselType === "cargo" || v.properties.vesselType === "container").length,
    passenger: allFeatures.filter((v) => v.properties.vesselType === "passenger").length,
    fishing: allFeatures.filter((v) => v.properties.vesselType === "fishing").length,
    military: allFeatures.filter((v) => v.properties.vesselType === "military").length,
  }), [allFeatures]);

  const onMapClick = useCallback((e: MapLayerMouseEvent) => {
    const feature = e.features?.[0];

    if (
      feature &&
      feature.layer.id === "vessels"
    ) {
      const coordinates = feature.geometry.type === "Point" ? feature.geometry.coordinates : null;
      if (!coordinates) return;
      const props = feature.properties as Record<string, unknown>;
      setSelectedVessel({
        type: "Feature",
        geometry: { type: "Point", coordinates: [Number(coordinates[0]), Number(coordinates[1])] },
        properties: {
          mmsi: String(props.mmsi ?? "—"),
          imo: props.imo ? String(props.imo) : undefined,
          name: String(props.name ?? "Unknown vessel"),
          vesselType: (String(props.vesselType ?? "other") as VesselFeature["properties"]["vesselType"]),
          speedKnots: Number(props.speedKnots ?? 0),
          headingDeg: Number(props.headingDeg ?? 0),
          courseDeg: Number(props.courseDeg ?? 0),
          flag: props.flag ? String(props.flag) : undefined,
          destination: props.destination ? String(props.destination) : undefined,
          eta: props.eta ? String(props.eta) : undefined,
          updatedAt: props.updatedAt ? String(props.updatedAt) : undefined,
        },
      });
    }
  }, []);

  // ── Pipeline step 9: Send viewport bbox to server so AISStream re-subscribes ──
  const sendBbox = useCallback(() => {
    const map = mapRef.current?.getMap();
    if (!map) return;
    const b = map.getBounds();
    const bbox: [[number, number], [number, number]] = [
      [b.getSouth(), b.getWest()],
      [b.getNorth(), b.getEast()],
    ];
    send({ type: "ais.bbox", bbox });
  }, [send]);

  const onMapLoad = useCallback((e?: any) => {
    const map = e?.target ?? mapRef.current?.getMap();
    if (!map) return;
    setMapLoaded(true);

    // Apply correct basemap for current theme immediately on load.
    const isDark = document.documentElement.dataset.theme === "dark";
    if (map.getLayer("base-light") && map.getLayer("base-dark")) {
      map.setLayoutProperty("base-light", "visibility", isDark ? "none" : "visible");
      map.setLayoutProperty("base-dark", "visibility", isDark ? "visible" : "none");
    }

    // Debug: log map state after load
    console.debug("[HormuzMap] map loaded", {
      sources: Object.keys(map.getStyle().sources),
      layerIds: map.getStyle().layers.map((l: any) => l.id),
      bounds: map.getBounds()?.toArray(),
    });

    // Create a small triangle SDF image for vessel markers
    const S = 20; // canvas size
    const canvas = document.createElement("canvas");
    canvas.width = S;
    canvas.height = S;
    const ctx = canvas.getContext("2d")!;
    ctx.clearRect(0, 0, S, S);
    ctx.fillStyle = "white";
    ctx.beginPath();
    ctx.moveTo(S / 2, 1);       // top point
    ctx.lineTo(S - 2, S - 2);   // bottom-right
    ctx.lineTo(2, S - 2);       // bottom-left
    ctx.closePath();
    ctx.fill();
    const imageData = ctx.getImageData(0, 0, S, S);
    if (!map.hasImage("vessel-tri")) {
      map.addImage("vessel-tri", imageData, { pixelRatio: 1, sdf: true });
    }

    // Add vessel symbol layer (triangle icon, rotated by heading, colored by type)
    if (!map.getLayer("vessels")) {
      map.addLayer({
        id: "vessels",
        type: "symbol",
        source: "vessels",
        minzoom: 0,
        maxzoom: 24,
        layout: {
          "icon-image": "vessel-tri",
          "icon-size": 0.45,
          "icon-rotate": ["get", "headingDeg"],
          "icon-rotation-alignment": "map",
          "icon-allow-overlap": true,
          "icon-ignore-placement": true,
        },
        paint: {
          "icon-color": [
            "match",
            ["get", "vesselType"],
            "oil_tanker", "#ff8a5a",
            "lng_carrier", "#7fd3ff",
            "container", "#b59bff",
            "cargo", "#d7a04a",
            "passenger", "#7fb7ff",
            "fishing", "#63c28f",
            "military", "#ff4d5a",
            "#667085",
          ],
          "icon-opacity": 0.9,
        },
      } as any);
    }

    // Push current vessel data into the source
    const currentData = vesselGeoJsonRef.current;
    const source = map.getSource("vessels") as GeoJSONSource | undefined;
    if (source && currentData.features.length > 0) {
      source.setData(currentData);
    }

    window.setTimeout(sendBbox, 50);
  }, [sendBbox]);

  // Re-send bbox when WS reconnects (in case map was already loaded)
  useEffect(() => {
    if (!connected || !mapLoaded) return;
    const timer = window.setTimeout(sendBbox, 100);
    return () => window.clearTimeout(timer);
  }, [connected, mapLoaded, sendBbox]);

  const applyBaseVisibility = useCallback((map: any, dark: boolean) => {
    if (!map.getLayer("base-light") || !map.getLayer("base-dark")) return;
    map.setLayoutProperty("base-light", "visibility", dark ? "none" : "visible");
    map.setLayoutProperty("base-dark", "visibility", dark ? "visible" : "none");
  }, []);

  // Dark/light toggle via layout visibility (no setStyle → no source/layer wipe)
  useEffect(() => {
    const map = mapRef.current?.getMap();
    if (!map || !mapLoaded) return;
    applyBaseVisibility(map, darkTheme);
  }, [darkTheme, mapLoaded, applyBaseVisibility]);

  const onMoveEnd = useCallback(() => {
    const now = Date.now();
    if (now - bboxSentAt.current < 2_000) return;
    bboxSentAt.current = now;
    sendBbox();
  }, [sendBbox]);

  return (
    <div
      className={cn(
        "relative h-full w-full overflow-hidden",
        className
      )}
    >
      <MapControls layers={activeLayers} onToggle={toggleLayer} />
      <MapLegend layers={activeLayers} />
      <div className="map-hud map-ctrl absolute right-3 top-3 z-20 flex max-w-[calc(100%-1.5rem)] flex-wrap items-center gap-1 rounded-xl p-1.5" dir={dir}>
        <span className="flex items-center gap-1.5 rounded-md bg-white/[0.06] px-2 py-1 font-mono text-[10px] font-semibold tracking-wider" dir="ltr">
          <span className={cn("live-dot", data?.vessels.stale && "bg-oil")} />
          AIS · {data?.vessels.stale ? t("map.stale") : t("map.live")}
        </span>
        <span className="h-4 w-px bg-white/15" />
        <span className="flex items-center gap-1.5 px-1.5 py-1 text-[11px] font-semibold">
          <Ship className="h-3.5 w-3.5" style={{ color: "#5cb8da" }} /> {vesselGeoJson.features.length}
        </span>
        <span className="h-4 w-px bg-white/15" />
        {([
          ["all", "map.all"],
          ["tanker", "map.tanker"],
          ["cargo", "map.cargo"],
          ["passenger", "map.passenger"],
          ["fishing", "map.fishing"],
          ["military", "map.military"],
        ] as const).map(([value, key]) => {
          const isActive = filter === value;
          return (
            <button
              key={value}
              onClick={() => setFilter(value)}
              className={cn("map-filter", isActive && "is-active")}
            >
              {t(key)}
              <span className="count">{typeCounts[value]}</span>
            </button>
          );
        })}
      </div>
      <Map
        ref={mapRef}
        initialViewState={{
          longitude: MAP_CENTER[0],
          latitude: MAP_CENTER[1],
          zoom: MAP_DEFAULT_ZOOM,
        }}
        minZoom={MAP_MIN_ZOOM}
        maxZoom={MAP_MAX_ZOOM}
        mapStyle={MAP_STYLE}
        onMoveEnd={onMoveEnd}
        onLoad={onMapLoad}
        interactiveLayerIds={[
          "vessels",
        ]}
        onClick={onMapClick}
        canvasContextAttributes={{ preserveDrawingBuffer: true }}
        style={{
          width: "100%",
          height: "100%",
        }}
      >
        {/* ── Declarative overlay sources + layers ──
            react-map-gl Source/Layer survive setStyle wipes via styledata listener.
            Render order: overlay layers first → vessel layer added on top in onMapLoad. */}

        {/* GeoJSON Sources for overlays */}
        <Source id="routes" type="geojson" data={SHIPPING_ROUTES} />
        <Source id="ports" type="geojson" data={PORTS} />
        <Source id="terminals" type="geojson" data={TERMINALS} />
        <Source id="riskZones" type="geojson" data={RISK_ZONES} />

        {/* Risk Zones */}
        <Layer
          id="riskZones-fill"
          type="fill"
          source="riskZones"
          layout={{ visibility: activeLayers.riskZones ? "visible" : "none" }}
          paint={{
            "fill-color": ["match", ["get", "level"], "critical", "rgba(239,68,68,0.18)", "elevated", "rgba(249,115,22,0.15)", "moderate", "rgba(245,158,11,0.12)", "rgba(14,165,233,0.10)"] as any,
            "fill-outline-color": ["match", ["get", "level"], "critical", "rgba(239,68,68,0.6)", "elevated", "rgba(249,115,22,0.5)", "moderate", "rgba(245,158,11,0.4)", "rgba(14,165,233,0.35)"] as any,
          } as any}
        />
        <Layer
          id="riskZones-border"
          type="line"
          source="riskZones"
          layout={{ visibility: activeLayers.riskZones ? "visible" : "none" }}
          paint={{
            "line-color": ["match", ["get", "level"], "critical", "#ef4444", "elevated", "#f97316", "moderate", "#f59e0b", "#0ea5e9"] as any,
            "line-width": 2,
            "line-dasharray": [4, 2],
          } as any}
        />
        <Layer
          id="riskZones-label"
          type="symbol"
          source="riskZones"
          layout={{
            visibility: activeLayers.riskZones ? "visible" : "none",
            "text-field": ["get", "name"] as any,
            "text-font": ["Open Sans Regular"] as any,
            "text-size": 10,
            "text-anchor": "center",
            "text-max-width": 8,
          } as any}
          paint={{
            "text-color": darkTheme ? "#e2e8f0" : "#1e293b",
            "text-halo-color": darkTheme ? "rgba(15,23,42,0.85)" : "rgba(255,255,255,0.95)",
            "text-halo-width": 2,
          } as any}
        />

        {/* Shipping Routes */}
        <Layer
          id="routes-line"
          type="line"
          source="routes"
          layout={{ visibility: activeLayers.routes ? "visible" : "none" }}
          paint={{
            "line-color": "#0ea5e9",
            "line-width": ["match", ["get", "type"], "main", 3, "lng", 2.5, 2] as any,
            "line-dasharray": [6, 3],
            "line-opacity": 0.8,
          } as any}
        />
        <Layer
          id="routes-label"
          type="symbol"
          source="routes"
          layout={{
            visibility: activeLayers.routes ? "visible" : "none",
            "text-field": ["get", "name"] as any,
            "text-font": ["Open Sans Regular"] as any,
            "text-size": 9,
            "symbol-placement": "line",
            "symbol-spacing": 200,
            "text-max-width": 12,
          } as any}
          paint={{
            "text-color": darkTheme ? "#93c5fd" : "#1e40af",
            "text-halo-color": darkTheme ? "rgba(15,23,42,0.9)" : "rgba(255,255,255,0.95)",
            "text-halo-width": 2,
          } as any}
        />

        {/* Ports */}
        <Layer
          id="ports-circle"
          type="circle"
          source="ports"
          layout={{ visibility: activeLayers.ports ? "visible" : "none" }}
          paint={{
            "circle-radius": ["match", ["get", "capacity"], "major", 8, "medium", 6, 5] as any,
            "circle-color": "#0ea5e9",
            "circle-stroke-color": "#fff",
            "circle-stroke-width": 1.5,
          } as any}
        />
        <Layer
          id="ports-label"
          type="symbol"
          source="ports"
          layout={{
            visibility: activeLayers.ports ? "visible" : "none",
            "text-field": ["get", "name"] as any,
            "text-font": ["Open Sans Regular"] as any,
            "text-size": 11,
            "text-anchor": "top",
            "text-offset": [0, 1.2] as any,
          } as any}
          paint={{
            "text-color": darkTheme ? "#e2e8f0" : "#1e293b",
            "text-halo-color": darkTheme ? "rgba(15,23,42,0.8)" : "rgba(255,255,255,0.95)",
            "text-halo-width": 2,
          } as any}
        />

        {/* Terminals */}
        <Layer
          id="terminals-circle"
          type="circle"
          source="terminals"
          layout={{ visibility: activeLayers.terminals ? "visible" : "none" }}
          paint={{
            "circle-radius": ["match", ["get", "type"], "lng", 8, 7] as any,
            "circle-color": ["match", ["get", "type"], "lng", "#a855f7", "#f59e0b"] as any,
            "circle-stroke-color": "#fff",
            "circle-stroke-width": 1.5,
          } as any}
        />
        <Layer
          id="terminals-label"
          type="symbol"
          source="terminals"
          layout={{
            visibility: activeLayers.terminals ? "visible" : "none",
            "text-field": ["get", "name"] as any,
            "text-font": ["Open Sans Regular"] as any,
            "text-size": 11,
            "text-anchor": "top",
            "text-offset": [0, 1.2] as any,
          } as any}
          paint={{
            "text-color": darkTheme ? "#e2e8f0" : "#1e293b",
            "text-halo-color": darkTheme ? "rgba(15,23,42,0.8)" : "rgba(255,255,255,0.95)",
            "text-halo-width": 2,
          } as any}
        />

        {/* Vessel Heatmap — uses the style-defined "vessels" source */}
        <Layer
          id="vessels-heatmap"
          type="heatmap"
          source="vessels"
          maxzoom={12}
          layout={{ visibility: activeLayers.heatmap ? "visible" : "none" }}
          paint={{
            "heatmap-weight": ["interpolate", ["linear"], ["get", "speedKnots"], 0, 0.3, 10, 0.8, 20, 1] as any,
            "heatmap-intensity": ["interpolate", ["linear"], ["zoom"], 0, 1, 9, 3, 12, 6] as any,
            "heatmap-color": ["interpolate", ["linear"], ["heatmap-density"], 0, "rgba(14,165,233,0)", 0.2, "rgba(14,165,233,0.3)", 0.4, "rgba(14,165,233,0.5)", 0.6, "rgba(245,158,11,0.6)", 0.8, "rgba(239,68,68,0.7)", 1, "rgba(239,68,68,0.9)"] as any,
            "heatmap-radius": ["interpolate", ["linear"], ["zoom"], 0, 6, 9, 25, 12, 40] as any,
            "heatmap-opacity": 0.8,
          } as any}
        />

        {events.map((evt) => {
          const Icon =
            SEVERITY_ICON[evt.severity];

          return (
            <Marker
              key={evt.id}
              longitude={evt.lon}
              latitude={evt.lat}
              anchor="bottom"
            >
              <div
                className={cn(
                  "flex h-6 w-6 items-center justify-center rounded-full ring-2 shadow-card",
                  SEVERITY_COLOR[evt.severity]
                )}
              >
                <Icon className="h-3.5 w-3.5" />
              </div>
            </Marker>
          );
        })}

        {selectedVessel && (
          <Popup
            longitude={
              selectedVessel.geometry.coordinates[0]
            }
            latitude={
              selectedVessel.geometry.coordinates[1]
            }
            onClose={() =>
              setSelectedVessel(null)
            }
            closeButton
            anchor="bottom"
          >
            <div
              className="p-1 text-xs"
              dir={dir}
            >
              <p className="font-semibold text-ink">
                {selectedVessel.properties.name}
              </p>

              <p className="text-muted">
                {t("map.destination")}{" "}
                {
                  selectedVessel.properties.destination
                }
              </p>

              <p
                className="font-mono text-muted"
                dir="ltr"
              >
                {
                  selectedVessel.properties.speedKnots
                }{" "}
                kn · MMSI{" "}
                {
                  selectedVessel.properties.mmsi
                }
              </p>
            </div>
          </Popup>
        )}
      </Map>

      {selectedVessel && !isLoading && (
        <div className="map-hud absolute bottom-3 right-3 z-20 w-[90vw] max-w-[288px] sm:w-[268px] rounded-xl p-3.5 safe-bottom" dir={dir}>
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-[13px] font-bold leading-snug">{selectedVessel.properties.name}</p>
              <p className="mt-0.5 font-mono text-[10px] text-white/45" dir="ltr">MMSI {selectedVessel.properties.mmsi}</p>
            </div>
            <button className="rounded-md p-1 text-white/60 transition hover:bg-white/10 hover:text-white" onClick={() => setSelectedVessel(null)}>
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="mt-2.5 grid grid-cols-2 gap-x-3 gap-y-1.5 text-[11px]">
            <span className="text-white/55">{t("map.speed")} <b className="font-mono text-white" dir="ltr">{selectedVessel.properties.speedKnots.toFixed(1)} kn</b></span>
            <span className="text-white/55">{t("map.course")} <b className="font-mono text-white" dir="ltr">{Math.round(selectedVessel.properties.courseDeg ?? 0)}°</b></span>
            <span className="text-white/55">{t("map.vesselType")} <b className="text-white">{selectedVessel.properties.vesselType}</b></span>
            <span className="text-white/55">{t("map.heading")} <b className="font-mono text-white" dir="ltr">{Math.round(selectedVessel.properties.headingDeg)}°</b></span>
          </div>
          {selectedVessel.properties.destination && <p className="mt-2.5 text-[11px] text-white/55">{t("map.destination")} <b className="text-white">{selectedVessel.properties.destination}</b></p>}
          {selectedVessel.properties.updatedAt && <p className="mt-1.5 text-[10px] text-white/35" dir={dir}>{t("map.updatedAt")} {new Date(selectedVessel.properties.updatedAt).toLocaleTimeString(locale === "fa" ? "fa-IR" : "en-US")}</p>}
        </div>
      )}

      {isLoading && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-[rgba(6,9,15,.7)] text-sm text-white/80 backdrop-blur-md">
          <span className="flex items-center gap-2">
            <span className="live-dot" /> {t("map.loading")}
          </span>
        </div>
      )}
    </div>
  );
});