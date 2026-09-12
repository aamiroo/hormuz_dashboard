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
 * Resolve all CSS custom properties on the live element tree, then inline
 * them so the off-screen clone renders correctly without a stylesheet.
 */
function inlineAllCssVars(root: HTMLElement) {
  // Collect every --custom-property from :root / html[data-theme] stylesheets
  const allVars = new Set<string>();
  try {
    for (const sheet of document.styleSheets) {
      for (const rule of (sheet.cssRules ?? [])) {
        if (rule instanceof CSSStyleRule) {
          for (let i = 0; i < rule.style.length; i++) {
            const prop = rule.style.item(i);
            if (prop && prop.startsWith("--")) allVars.add(prop);
          }
        }
      }
    }
  } catch { /* cross-origin sheet – skip */ }

  const tree = [root, ...root.querySelectorAll<HTMLElement>("*")];
  for (const el of tree) {
    const cs = getComputedStyle(el);
    for (const v of allVars) {
      const val = cs.getPropertyValue(v).trim();
      if (val) el.style.setProperty(v, val);
    }
    // Resolve computed background + color for elements that rely on
    // inherited / translucent values
    const bg = cs.backgroundColor;
    if (bg && bg !== "rgba(0, 0, 0, 0)" && bg !== "transparent") {
      el.style.backgroundColor = bg;
    }
    const c = cs.color;
    if (c) el.style.color = c;
    const bc = cs.borderColor;
    if (bc && bc !== "rgb(0, 0, 0)") el.style.borderColor = bc;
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

  // Deep-clone the node so we can inline vars without mutating the live DOM
  const clone = node.cloneNode(true) as HTMLElement;

  // Give clone explicit dimensions so the renderer doesn't collapse it
  const rect = node.getBoundingClientRect();
  clone.style.position = "fixed";
  clone.style.top = "-9999px";
  clone.style.left = "-9999px";
  clone.style.width = `${rect.width}px`;
  clone.style.maxWidth = `${rect.width}px`;
  clone.style.height = `${node.scrollHeight}px`;
  clone.style.zIndex = "-1";
  clone.style.overflow = "hidden";
  clone.style.margin = "0";
  clone.style.padding = node.style.padding || "";

  document.body.appendChild(clone);

  // Inline AFTER appending so getComputedStyle picks up stylesheet vars
  try {
    inlineAllCssVars(clone);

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
