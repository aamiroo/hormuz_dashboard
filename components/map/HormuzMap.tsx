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
import { useDashboardLive } from "@/components/providers/DashboardLiveProvider";
import { useLocale } from "@/lib/i18n";

import {
  MAP_STYLE,
  HORMUZ_CENTER,
  HORMUZ_DEFAULT_ZOOM,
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
  info: "text-accent bg-accent-soft ring-accent/30",
  warning: "text-oil bg-oil/10 ring-oil/30",
  critical: "text-down bg-down/10 ring-down/30",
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
  const { send, connected } = useDashboardLive();
  const { locale, dir, t } = useLocale();
  const bboxSentAt = useRef(0);

  const [selectedVessel, setSelectedVessel] = useState<VesselFeature | null>(null);
  const [filter, setFilter] = useState<"all" | "tanker" | "cargo" | "passenger" | "fishing" | "military">("all");
  const [darkTheme, setDarkTheme] = useState(false);
  const [mapLoaded, setMapLoaded] = useState(false);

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
            "oil_tanker", "#F97316",
            "lng_carrier", "#06B7DE",
            "container", "#6366F1",
            "cargo", "#CA8A04",
            "passenger", "#A855F7",
            "fishing", "#10B981",
            "military", "#EF4444",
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

    window.setTimeout(sendBbox, 200);
  }, [sendBbox]);

  // Re-send bbox when WS reconnects (in case map was already loaded)
  useEffect(() => {
    if (!connected || !mapLoaded) return;
    const timer = window.setTimeout(sendBbox, 300);
    return () => window.clearTimeout(timer);
  }, [connected, mapLoaded, sendBbox]);

  // Dark/light toggle via layout visibility (no setStyle → no source/layer wipe)
  useEffect(() => {
    const map = mapRef.current?.getMap();
    if (!map || !mapLoaded) return;
    map.setLayoutProperty("base-light", "visibility", darkTheme ? "none" : "visible");
    map.setLayoutProperty("base-dark", "visibility", darkTheme ? "visible" : "none");
  }, [darkTheme, mapLoaded]);

  // Re-send bbox when WS reconnects (in case map was already loaded)
  useEffect(() => {
    if (!connected || !mapLoaded) return;
    const timer = window.setTimeout(sendBbox, 300);
    return () => window.clearTimeout(timer);
  }, [connected, mapLoaded, sendBbox]);

  const onMoveEnd = useCallback(() => {
    const now = Date.now();
    if (now - bboxSentAt.current < 5_000) return;
    bboxSentAt.current = now;
    sendBbox();
  }, [sendBbox]);

  return (
    <div
      className={cn(
        "relative h-full w-full overflow-hidden rounded-xl border border-border",
        className
      )}
    >
      <div className="map-ctrl absolute right-3 top-3 z-10 flex flex-wrap items-center gap-1 rounded-xl border border-white/15 bg-[#0a0d1e]/75 p-1.5 text-white shadow-lg backdrop-blur-xl" dir={dir}>
        <span className="flex items-center gap-1.5 px-2 py-1 text-[11px] font-semibold"><Ship className="h-3.5 w-3.5 text-accent" /> {vesselGeoJson.features.length}</span>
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
              className={cn(
                "cursor-pointer rounded-md px-2.5 py-1 text-[11px] font-medium transition-all duration-150",
                isActive
                  ? "bg-cyan-400/90 text-slate-900 shadow-sm"
                  : "bg-white/5 text-white/70 hover:bg-white/15 hover:text-white",
              )}
            >
              {t(key)}
              <span className={cn("ml-1 text-[9px]", isActive ? "text-slate-700" : "text-white/40")}>
                {typeCounts[value]}
              </span>
            </button>
          );
        })}
      </div>
      <div className="absolute left-3 top-3 z-10 rounded-lg border border-white/10 bg-black/60 px-2.5 py-1.5 text-[10px] text-white shadow-lg backdrop-blur-md" dir="ltr">
        <div className="flex items-center gap-1.5"><span className="live-dot" /> AIS · {data?.vessels.stale ? t("map.stale") : t("map.live")}</div>
      </div>
      <Map
        ref={mapRef}
        initialViewState={{
          longitude: HORMUZ_CENTER[0],
          latitude: HORMUZ_CENTER[1],
          zoom: HORMUZ_DEFAULT_ZOOM,
        }}
        minZoom={3}
        maxZoom={18}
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
        {/* vessels source+layer are defined in MAP_STYLE */}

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
              dir="rtl"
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
        <div className="absolute bottom-3 right-3 z-10 w-[90vw] max-w-[280px] sm:w-[260px] rounded-2xl border border-white/15 bg-[#0a0d1e]/85 backdrop-blur-xl p-3.5 text-white shadow-2xl safe-bottom" dir="rtl">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-sm font-bold">{selectedVessel.properties.name}</p>
              <p className="mt-0.5 text-[10px] text-white/50">MMSI {selectedVessel.properties.mmsi}</p>
            </div>
            <button className="rounded-md p-1 hover:bg-white/10" onClick={() => setSelectedVessel(null)}>
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="mt-2.5 grid grid-cols-2 gap-x-3 gap-y-1.5 text-[11px]">
            <span className="text-white/60">{t("map.speed")} <b className="font-mono text-white">{selectedVessel.properties.speedKnots.toFixed(1)} kn</b></span>
            <span className="text-white/60">{t("map.course")} <b className="font-mono text-white">{Math.round(selectedVessel.properties.courseDeg ?? 0)}°</b></span>
            <span className="text-white/60">{t("map.vesselType")} <b className="text-white">{selectedVessel.properties.vesselType}</b></span>
            <span className="text-white/60">{t("map.heading")} <b className="font-mono text-white">{Math.round(selectedVessel.properties.headingDeg)}°</b></span>
          </div>
          {selectedVessel.properties.destination && <p className="mt-2.5 text-[11px] text-white/60">{t("map.destination")} <b className="text-white">{selectedVessel.properties.destination}</b></p>}
          {selectedVessel.properties.updatedAt && <p className="mt-1.5 text-[10px] text-white/35">{t("map.updatedAt")} {new Date(selectedVessel.properties.updatedAt).toLocaleTimeString(locale === "fa" ? "fa-IR" : "en-US")}</p>}
        </div>
      )}

      {isLoading && (
        <div className="absolute inset-0 flex items-center justify-center bg-surface/80 text-sm text-muted backdrop-blur-md">
          {t("map.loading")}
        </div>
      )}
    </div>
  );
});