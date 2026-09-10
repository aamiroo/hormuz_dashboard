"use client";

import { useState } from "react";
import { Camera, ImageDown } from "lucide-react";
import { exportDashboardImage, exportMapImage } from "@/lib/export-utils";
import type { HormuzMapHandle } from "@/components/map/HormuzMap";
import { useLocale } from "@/lib/i18n";
import { cn } from "@/lib/utils";

interface ExportButtonsProps {
  mapRef?: React.RefObject<HormuzMapHandle | null>;
  dashboardRef?: React.RefObject<HTMLElement | null>;
  targetRef?: React.RefObject<HTMLElement | null>;
}

export function ExportButtons({
  mapRef,
  dashboardRef,
  targetRef,
}: ExportButtonsProps) {
  const [busy, setBusy] = useState<"map" | "dashboard" | null>(null);
  const { t } = useLocale();
  const ref = targetRef ?? dashboardRef;

  const handleExportMap = async () => {
    if (!mapRef) return;
    const dataUrl = mapRef.current?.exportImage();
    if (!dataUrl) return;
    setBusy("map");
    try {
      await exportMapImage(dataUrl);
    } finally {
      setBusy(null);
    }
  };

  const handleExportDashboard = async () => {
    const el = ref?.current;
    if (!el) return;
    setBusy("dashboard");
    try {
      await exportDashboardImage(el);
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="flex gap-1.5 sm:gap-2" data-export-ignore="true">
      {mapRef && (
        <button
          onClick={handleExportMap}
          disabled={busy !== null}
          className="icon-button"
        >
          <ImageDown className="h-3.5 w-3.5" />
        </button>
      )}
      <button
        onClick={handleExportDashboard}
        disabled={busy !== null}
        className="icon-button"
      >
        <Camera className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}