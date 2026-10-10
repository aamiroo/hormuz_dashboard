"use client";

import { Layers, X } from "lucide-react";
import { useState } from "react";
import { useLocale } from "@/lib/i18n";
import { MAP_LAYER_DEFS } from "./mapLayers";
import { cn } from "@/lib/utils";

const LAYER_COLORS: Record<string, string> = {
  heatmap: "#5cb8da",
  routes: "#5cb8da",
  ports: "#5cb8da",
  terminals: "#d3a95c",
  riskZones: "#e2685a",
};

interface MapControlsProps {
  layers: Record<string, boolean>;
  onToggle: (id: string) => void;
}

/* ── Layer toggle row ── */
function LayerToggle({
  active,
  color,
  label,
  onClick,
}: {
  active: boolean;
  color: string;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-[11.5px] font-medium transition-all duration-150",
        active
          ? "bg-white/10 text-white"
          : "bg-transparent text-white/45 hover:bg-white/[0.06] hover:text-white/75"
      )}
    >
      <span
        className="h-2 w-2 shrink-0 rounded-[3px] transition-all"
        style={{
          backgroundColor: active ? color : "rgba(255,255,255,0.16)",
          boxShadow: active ? `0 0 8px ${color}66` : "none",
        }}
      />
      <span className="truncate">{label}</span>
      <span
        className={cn(
          "ms-auto font-mono text-[9px] tracking-wider",
          active ? "text-white/70" : "text-white/25"
        )}
        dir="ltr"
      >
        {active ? "ON" : "OFF"}
      </span>
    </button>
  );
}

export function MapControls({ layers, onToggle }: MapControlsProps) {
  const [open, setOpen] = useState(false);
  const { t, dir } = useLocale();

  const activeCount = Object.values(layers).filter(Boolean).length;

  return (
    <div className="absolute left-3 top-3 z-20" dir={dir}>
      {/* trigger button */}
      <button
        onClick={() => setOpen(!open)}
        className={cn(
          "map-hud flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[11px] font-semibold transition-all",
          open && "border-accent/40"
        )}
        aria-label={t("map.layers")}
      >
        <Layers className="h-3.5 w-3.5" style={{ color: "#5cb8da" }} />
        <span>{t("map.layers")}</span>
        {activeCount > 0 && (
          <span className="flex h-4 min-w-[16px] items-center justify-center rounded-full px-1 font-mono text-[9px] font-bold text-[#05131b]" style={{ background: "var(--accent)" }}>
            {activeCount}
          </span>
        )}
      </button>

      {/* dropdown panel */}
      {open && (
        <div className="map-hud mt-1.5 flex w-52 flex-col gap-0.5 rounded-xl p-1.5" dir={dir}>
          <div className="flex items-center justify-between px-1.5 pb-1 pt-0.5">
            <span className="font-mono text-[9.5px] font-semibold uppercase tracking-[.14em] text-white/45">
              {t("map.overlayLayers")}
            </span>
            <button
              onClick={() => setOpen(false)}
              className="rounded p-0.5 text-white/35 transition-colors hover:text-white"
            >
              <X className="h-3 w-3" />
            </button>
          </div>

          {MAP_LAYER_DEFS.map((def) => (
            <LayerToggle
              key={def.id}
              active={!!layers[def.id]}
              color={LAYER_COLORS[def.id] ?? "#fff"}
              label={t(def.labelKey)}
              onClick={() => onToggle(def.id)}
            />
          ))}
        </div>
      )}
    </div>
  );
}

/* ── Dynamic Legend ── */
interface MapLegendProps {
  layers: Record<string, boolean>;
}

const LEGEND_ITEMS: {
  id: string;
  labelKey: string;
  color: string;
  type: "line" | "fill" | "circle" | "gradient";
}[] = [
  { id: "heatmap", labelKey: "map.layer.heatmap", color: "#5cb8da", type: "gradient" },
  { id: "routes", labelKey: "map.layer.routes", color: "#5cb8da", type: "line" },
  { id: "ports", labelKey: "map.layer.ports", color: "#5cb8da", type: "circle" },
  { id: "terminals", labelKey: "map.layer.terminals", color: "#d3a95c", type: "circle" },
  { id: "riskZones", labelKey: "map.layer.riskZones", color: "#e2685a", type: "fill" },
];

export function MapLegend({ layers }: MapLegendProps) {
  const { t, dir } = useLocale();
  const active = LEGEND_ITEMS.filter((item) => layers[item.id]);
  if (active.length === 0) return null;

  return (
    <div
      className="map-hud absolute bottom-3 left-3 z-20 rounded-xl px-2.5 py-2"
      dir={dir}
    >
      <div className="mb-1.5 hidden font-mono text-[9px] font-semibold uppercase tracking-[.16em] text-white/40 sm:block">
        {t("map.overlayLayers")}
      </div>
      <div className="flex flex-wrap gap-x-3 gap-y-1">
        {active.map((item) => (
          <div key={item.id} className="flex items-center gap-1.5 text-[10px] text-white/65">
            {item.type === "gradient" ? (
              <div className="h-1.5 w-6 rounded-sm" style={{ background: "linear-gradient(90deg, #5cb8da, #d3a95c, #e2685a)" }} />
            ) : item.type === "line" ? (
              <div className="h-0 w-3 border-t-[1.5px] border-dashed" style={{ borderColor: item.color }} />
            ) : item.type === "fill" ? (
              <div className="h-2.5 w-2.5 rounded-sm border border-dashed" style={{ backgroundColor: item.color + "30", borderColor: item.color + "80" }} />
            ) : (
              <div className="h-2 w-2 rounded-full" style={{ backgroundColor: item.color }} />
            )}
            <span className="font-medium">{t(item.labelKey)}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
