import { domToPng } from "modern-screenshot";

const SOURCE_LABEL = "منبع: داشبورد پایش تنگه هرمز — داده‌ها نمایشی/تخمینی";

/** Draws a semi-transparent watermark strip (date + source) onto a dataURL image. */
export async function watermarkImage(dataUrl: string): Promise<string> {
  const img = new Image();
  img.src = dataUrl;
  await new Promise((resolve, reject) => {
    img.onload = resolve;
    img.onerror = reject;
  });

  const canvas = document.createElement("canvas");
  canvas.width = img.width;
  canvas.height = img.height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return dataUrl;

  ctx.drawImage(img, 0, 0);

  const barHeight = Math.max(28, Math.round(img.height * 0.035));
  ctx.fillStyle = "rgba(16, 24, 40, 0.72)";
  ctx.fillRect(0, img.height - barHeight, img.width, barHeight);

  ctx.fillStyle = "#FFFFFF";
  ctx.font = `${Math.round(barHeight * 0.42)}px sans-serif`;
  ctx.textBaseline = "middle";

  const dateStr = new Intl.DateTimeFormat("fa-IR", { dateStyle: "medium", timeStyle: "short" }).format(new Date());

  ctx.textAlign = "left";
  ctx.fillText(dateStr, 12, img.height - barHeight / 2);
  ctx.textAlign = "right";
  ctx.fillText(SOURCE_LABEL, img.width - 12, img.height - barHeight / 2);

  return canvas.toDataURL("image/png", 1.0);
}

export function downloadDataUrl(dataUrl: string, filename: string) {
  const a = document.createElement("a");
  a.href = dataUrl;
  a.download = filename;
  a.click();
}

/** Exports the map-only canvas (dataUrl comes from HormuzMapHandle.exportImage()). */
export async function exportMapImage(dataUrl: string) {
  const watermarked = await watermarkImage(dataUrl);
  downloadDataUrl(watermarked, `hormuz-map-${Date.now()}.png`);
}

/**
 * Inline all CSS custom properties on every element in `node` so that
 * modern-screenshot sees resolved colours rather than var(--...) tokens.
 */
function inlineCssVars(root: HTMLElement) {
  const computedStyle = getComputedStyle(root);
  const cssVars = [
    "--bg", "--surface", "--ink", "--muted", "--border",
    "--accent", "--accent-soft", "--gold", "--gold-soft",
    "--persian-teal", "--persian-teal-soft",
  ];
  for (const el of [root, ...root.querySelectorAll<HTMLElement>("*")]) {
    const style = getComputedStyle(el);
    for (const v of cssVars) {
      const val = style.getPropertyValue(v).trim();
      if (val) el.style.setProperty(v, val);
    }
    // Also resolve background-color so dark surfaces render correctly
    const bg = style.backgroundColor;
    if (bg && bg !== "rgba(0, 0, 0, 0)" && bg !== "transparent") {
      el.style.backgroundColor = bg;
    }
    const color = style.color;
    if (color) el.style.color = color;
  }
}

/**
 * Exports the full dashboard DOM node as a high-res PNG.
 * Uses modern-screenshot rather than html2canvas: html2canvas frequently
 * renders WebGL canvases (our MapLibre map) as blank because it doesn't
 * read the GL drawing buffer — modern-screenshot handles this correctly.
 */
export async function exportDashboardImage(node: HTMLElement) {
  const isDark = document.documentElement.dataset.theme === "dark";

  // Clone node and inline CSS variables to ensure correct dark mode rendering
  const clone = node.cloneNode(true) as HTMLElement;
  inlineCssVars(clone);

  // Temporarily inject clone off-screen for capture
  clone.style.position = "fixed";
  clone.style.top = "-9999px";
  clone.style.left = "-9999px";
  clone.style.width = `${node.scrollWidth}px`;
  clone.style.zIndex = "-1";
  document.body.appendChild(clone);

  try {
    const dataUrl = await domToPng(clone, {
      scale: 2,
      backgroundColor: isDark ? "#0b1120" : "#f0f4f8",
      filter: (el) => !(el instanceof HTMLElement && el.dataset.exportIgnore === "true"),
    });
    const watermarked = await watermarkImage(dataUrl);
    downloadDataUrl(watermarked, `hormuz-dashboard-${Date.now()}.png`);
  } finally {
    document.body.removeChild(clone);
  }
}
