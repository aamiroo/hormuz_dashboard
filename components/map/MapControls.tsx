"use client";

import { Layers, X } from "lucide-react";
import { useState } from "react";
import { useLocale } from "@/lib/i18n";
import { MAP_LAYER_DEFS } from "./mapLayers";
import { cn } from "@/lib/utils";

const LAYER_COLORS: Record<string, string> = {
  heatmap: "#ff5a66",
  routes: "#ff7a86",
  ports: "#63c28f",
  terminals: "#d7a04a",
  riskZones: "#ff4d5a",
};

interface MapControlsProps {
  layers: Record<string, boolean>;
  onToggle: (id: string) => void;
}

function LayerToggle({ active, color, label, onClick }: { active: boolean; color: string; label: string; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "flex w-full items-center gap-2 rounded-[4px] px-2 py-2 text-[11px] transition-colors duration-150",
        active ? "bg-white/8 text-[#e6ebe8]" : "text-white/55 hover:bg-white/[0.05] hover:text-white/80"
      )}
    >
      <span className="h-2 w-2 shrink-0 rounded-[2px]" style={{ backgroundColor: active ? color : "rgba(255,255,255,0.18)" }} />
      <span className="truncate">{label}</span>
      <span className={cn("ms-auto font-mono text-[9px]", active ? "text-white/65" : "text-white/30")} dir="ltr">{active ? "ON" : "OFF"}</span>
    </button>
  );
}

export function MapControls({ layers, onToggle }: MapControlsProps) {
  const [open, setOpen] = useState(false);
  const { t, dir } = useLocale();
  const activeCount = Object.values(layers).filter(Boolean).length;

  return (
    <div className="absolute left-3 top-3 z-20" dir={dir}>
      <button onClick={() => setOpen(!open)} className="map-hud flex items-center gap-2 rounded-[6px] px-3 py-2 text-[11px] font-medium text-[#e6ebe8]" aria-label={t("map.layers")}>
        <Layers className="h-3.5 w-3.5 text-[#ff7a86]" />
        <span>{t("map.layers")}</span>
        {activeCount > 0 && <span className="flex h-4 min-w-[16px] items-center justify-center rounded-[3px] bg-[rgba(255,77,90,0.16)] px-1 font-mono text-[9px] font-medium text-[#ffb3b8]">{activeCount}</span>}
      </button>

      {open && (
        <div className="map-hud mt-2 flex w-52 flex-col gap-1 rounded-[8px] p-2" dir={dir}>
          <div className="flex items-center justify-between px-1 pb-1">
            <span className="font-mono text-[9px] font-medium uppercase tracking-[.08em] text-white/45">{t("map.overlayLayers")}</span>
            <button onClick={() => setOpen(false)} className="rounded p-1 text-white/40 transition-colors hover:text-white/80"><X className="h-3 w-3" /></button>
          </div>
          {MAP_LAYER_DEFS.map((def) => (
            <LayerToggle key={def.id} active={!!layers[def.id]} color={LAYER_COLORS[def.id] ?? "#fff"} label={t(def.labelKey)} onClick={() => onToggle(def.id)} />
          ))}
        </div>
      )}
    </div>
  );
}

interface MapLegendProps { layers: Record<string, boolean>; }

const LEGEND_ITEMS: { id: string; labelKey: string; color: string; type: "line" | "fill" | "circle" | "gradient"; }[] = [
  { id: "heatmap", labelKey: "map.layer.heatmap", color: "#ff5a66", type: "gradient" },
  { id: "routes", labelKey: "map.layer.routes", color: "#ff7a86", type: "line" },
  { id: "ports", labelKey: "map.layer.ports", color: "#63c28f", type: "circle" },
  { id: "terminals", labelKey: "map.layer.terminals", color: "#d7a04a", type: "circle" },
  { id: "riskZones", labelKey: "map.layer.riskZones", color: "#ff4d5a", type: "fill" },
];

export function MapLegend({ layers }: MapLegendProps) {
  const { t, dir } = useLocale();
  const active = LEGEND_ITEMS.filter((item) => layers[item.id]);
  if (active.length === 0) return null;

  return (
    <div className="map-hud absolute bottom-3 left-3 z-20 rounded-[8px] px-3 py-2" dir={dir}>
      <div className="mb-2 hidden font-mono text-[9px] font-medium uppercase tracking-[.08em] text-white/40 sm:block">{t("map.overlayLayers")}</div>
      <div className="flex flex-wrap gap-x-3 gap-y-1.5">
        {active.map((item) => (
          <div key={item.id} className="flex items-center gap-2 text-[10px] text-white/65">
            {item.type === "gradient" ? (
              <div className="h-1.5 w-6 rounded-[2px]" style={{ background: "linear-gradient(90deg, #3a0f14, #ff4d5a, #ffb3b8)" }} />
            ) : item.type === "line" ? (
              <div className="h-0 w-3 border-t border-dashed" style={{ borderColor: item.color }} />
            ) : item.type === "fill" ? (
              <div className="h-2.5 w-2.5 rounded-[2px] border border-dashed" style={{ backgroundColor: item.color + "30", borderColor: item.color + "80" }} />
            ) : (
              <div className="h-2 w-2 rounded-full" style={{ backgroundColor: item.color }} />
            )}
            <span>{t(item.labelKey)}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
