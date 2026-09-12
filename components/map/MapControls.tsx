"use client";

import { Layers, X } from "lucide-react";
import { useState } from "react";
import { useLocale } from "@/lib/i18n";
import { MAP_LAYER_DEFS } from "./mapLayers";
import { cn } from "@/lib/utils";

const LAYER_COLORS: Record<string, string> = {
  heatmap: "#0ea5e9",
  routes: "#0ea5e9",
  ports: "#0ea5e9",
  terminals: "#f59e0b",
  riskZones: "#ef4444",
};

interface MapControlsProps {
  layers: Record<string, boolean>;
  onToggle: (id: string) => void;
}

/* ── Compact toggle chip ── */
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
        "flex items-center gap-1.5 rounded-lg px-2 py-1 text-[11px] font-medium transition-all duration-150",
        active
          ? "bg-white/10 text-white"
          : "bg-white/[0.03] text-white/40 hover:bg-white/[0.06] hover:text-white/60"
      )}
    >
      {/* status dot */}
      <span
        className="h-1.5 w-1.5 rounded-full shrink-0 transition-colors"
        style={{ backgroundColor: active ? color : "rgba(255,255,255,0.15)" }}
      />
      <span className="truncate">{label}</span>
    </button>
  );
}

export function MapControls({ layers, onToggle }: MapControlsProps) {
  const [open, setOpen] = useState(false);
  const { t, dir } = useLocale();

  const activeCount = Object.values(layers).filter(Boolean).length;

  return (
    <div className="absolute top-3 left-3 z-20" dir={dir}>
      {/* trigger button */}
      <button
        onClick={() => setOpen(!open)}
        className={cn(
          "map-control-btn flex items-center gap-1 rounded-lg px-2 py-1.5 text-[11px] font-semibold backdrop-blur-xl transition-all",
          open
            ? "bg-white/15 text-white"
            : "bg-black/40 text-white/80 hover:bg-black/50 hover:text-white"
        )}
        aria-label="Toggle map layers"
      >
        <Layers className="h-3 w-3" />
        <span>{t("map.layers")}</span>
        {activeCount > 0 && (
          <span className="ml-0.5 flex h-3.5 min-w-[14px] items-center justify-center rounded-full bg-accent px-1 text-[8px] font-bold text-white">
            {activeCount}
          </span>
        )}
      </button>

      {/* dropdown panel */}
      {open && (
        <div
          className="mt-1 flex w-48 flex-col gap-1 rounded-xl border border-white/[0.08] bg-black/40 p-1.5 backdrop-blur-xl shadow-2xl"
          dir={dir}
        >
          <div className="flex items-center justify-between px-1 pb-0.5">
            <span className="text-[10px] font-semibold text-white/50">
              {t("map.overlayLayers")}
            </span>
            <button
              onClick={() => setOpen(false)}
              className="rounded p-0.5 text-white/30 hover:text-white/70 transition-colors"
            >
              <X className="h-3 w-3" />
            </button>
          </div>

          <div className="flex flex-wrap gap-1">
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
  { id: "heatmap", labelKey: "map.layer.heatmap", color: "#0ea5e9", type: "gradient" },
  { id: "routes", labelKey: "map.layer.routes", color: "#0ea5e9", type: "line" },
  { id: "ports", labelKey: "map.layer.ports", color: "#0ea5e9", type: "circle" },
  { id: "terminals", labelKey: "map.layer.terminals", color: "#f59e0b", type: "circle" },
  { id: "riskZones", labelKey: "map.layer.riskZones", color: "#ef4444", type: "fill" },
];

export function MapLegend({ layers }: MapLegendProps) {
  const { t, dir } = useLocale();
  const active = LEGEND_ITEMS.filter((item) => layers[item.id]);
  if (active.length === 0) return null;

  return (
    <div
      className="absolute bottom-3 left-3 z-20 rounded-xl border border-white/[0.08] bg-black/40 px-2.5 py-2 backdrop-blur-xl"
      dir={dir}
    >
      <div className="flex flex-wrap gap-x-3 gap-y-1">
        {active.map((item) => (
          <div key={item.id} className="flex items-center gap-1.5 text-[10px] text-white/60">
            {item.type === "gradient" ? (
              <div className="h-1.5 w-6 rounded-sm" style={{ background: "linear-gradient(90deg, #0ea5e9, #f59e0b, #ef4444)" }} />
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
