import { domToPng } from "modern-screenshot";

const SOURCE_LABEL = "منبع: داشبورد پایش تنگه هرمز — داده‌ها نمایشی/تخمینی";

/** Browsers cap a canvas around 16384px per side and ~268MP in area. */
const MAX_SIDE = 16000;
const MAX_AREA = 240_000_000;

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

function exportScale(width: number, height: number) {
  const bySide = Math.min(MAX_SIDE / width, MAX_SIDE / height);
  const byArea = Math.sqrt(MAX_AREA / (width * height));
  return Math.max(0.5, Math.min(2, bySide, byArea));
}

/** rAF is throttled to never-fire in a background tab, so cap the settle wait. */
function nextPaint() {
  return new Promise<void>((resolve) => {
    requestAnimationFrame(() => resolve());
    setTimeout(resolve, 300);
  });
}

/**
 * Exports the whole dashboard node as a PNG.
 *
 * Captured from the live tree, not a manual clone: `cloneNode()` copies canvas
 * elements empty, which blanked out the MapLibre map, and the off-screen clone
 * re-resolved every sticky/fixed rail against the viewport instead of the page.
 * `data-export-capture` freezes scroll-dependent styling (reveal opacity, the
 * sidebar rail, marquees) so sections the user never scrolled to still render.
 */
export async function exportDashboardImage(node: HTMLElement) {
  const isDark = document.documentElement.dataset.theme === "dark";

  document.documentElement.dataset.exportCapture = "1";
  try {
    await document.fonts.ready;
    await nextPaint();

    const rect = node.getBoundingClientRect();
    const width = Math.ceil(rect.width);
    const height = Math.max(Math.ceil(rect.height), node.scrollHeight);

    const dataUrl = await domToPng(node, {
      width,
      height,
      scale: exportScale(width, height),
      backgroundColor: isDark ? "#0b1120" : "#f0f4f8",
      filter: (el) => !(el instanceof HTMLElement && el.dataset.exportIgnore === "true"),
    });

    const watermarked = await watermarkImage(dataUrl);
    downloadDataUrl(watermarked, `hormuz-dashboard-${Date.now()}.png`);
  } finally {
    delete document.documentElement.dataset.exportCapture;
  }
}
