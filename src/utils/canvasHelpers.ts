import { getFilterById } from '../data/filters';
import { getStickerById } from '../data/stickers';
import type { FilterId, StickerInstance } from '../types/studio';

export function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    if (!src.startsWith('data:') && !src.startsWith('blob:')) {
      img.crossOrigin = 'anonymous';
    }
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('图片加载失败'));
    img.src = src;
  });
}

export function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

export function drawImageCover(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement | HTMLCanvasElement,
  dx: number,
  dy: number,
  dw: number,
  dh: number
): void {
  const iw =
    img instanceof HTMLImageElement ? img.naturalWidth || img.width || dw : img.width || dw;
  const ih =
    img instanceof HTMLImageElement ? img.naturalHeight || img.height || dh : img.height || dh;
  const scale = Math.max(dw / iw, dh / ih);
  const rw = iw * scale;
  const rh = ih * scale;
  const rx = dx + (dw - rw) / 2;
  const ry = dy + (dh - rh) / 2;
  ctx.drawImage(img, rx, ry, rw, rh);
}

/**
 * Rasterizes an HTMLImageElement (especially SVG data URLs) into an offscreen bitmap
 * canvas so `ctx.filter` and `drawImage` behave consistently across Chromium and Safari.
 */
function rasterizeImageToCanvas(
  img: HTMLImageElement,
  targetW: number,
  targetH: number
): HTMLCanvasElement {
  const iw = img.naturalWidth || img.width || targetW;
  const ih = img.naturalHeight || img.height || targetH;
  const scale = Math.max(targetW / iw, targetH / ih);
  const rw = Math.max(1, Math.round(iw * scale));
  const rh = Math.max(1, Math.round(ih * scale));

  const offscreen = document.createElement('canvas');
  offscreen.width = rw;
  offscreen.height = rh;
  const offCtx = offscreen.getContext('2d');
  if (offCtx) {
    offCtx.drawImage(img, 0, 0, rw, rh);
  }
  return offscreen;
}

/**
 * Renders the user artwork (or preset illustration) with active filter + stickers
 * into the target rectangle `(x, y, w, h)` on `ctx`.
 */
export async function drawComposedArtwork(
  ctx: CanvasRenderingContext2D,
  options: {
    artworkUrl: string;
    filterId: FilterId;
    stickers: StickerInstance[];
    x: number;
    y: number;
    w: number;
    h: number;
    radius?: number;
  }
): Promise<void> {
  const { artworkUrl, filterId, stickers, x, y, w, h, radius = 0 } = options;
  const baseImg = await loadImage(artworkUrl);
  const rasterized = rasterizeImageToCanvas(baseImg, w, h);
  const filterPreset = getFilterById(filterId);

  ctx.save();
  if (radius > 0) {
    drawRoundedRectPath(ctx, x, y, w, h, radius);
    ctx.clip();
  } else {
    ctx.beginPath();
    ctx.rect(x, y, w, h);
    ctx.clip();
  }

  // Apply CSS-compatible canvas filter when supported
  if (typeof ctx.filter === 'string' && filterPreset.cssFilter !== 'none') {
    ctx.filter = filterPreset.cssFilter;
  }
  drawImageCover(ctx, rasterized, x, y, w, h);
  ctx.filter = 'none';

  // Color wash overlay so filters also work gracefully on Safari
  if (filterPreset.overlayColor !== 'rgba(0,0,0,0)') {
    ctx.save();
    ctx.globalCompositeOperation = filterPreset.overlayBlend;
    ctx.fillStyle = filterPreset.overlayColor;
    ctx.fillRect(x, y, w, h);
    ctx.restore();
  }

  // Draw stickers in order
  const baseStickerSize = Math.min(w, h) * 0.24;
  for (const sticker of stickers) {
    const preset = getStickerById(sticker.presetId);
    if (!preset) continue;
    try {
      const stickerImg = await loadImage(preset.dataUrl);
      const natW = stickerImg.naturalWidth || 160;
      const natH = stickerImg.naturalHeight || 160;
      const aspect = natW / natH;
      const drawW = baseStickerSize * sticker.scale * (aspect >= 1 ? 1 : aspect);
      const drawH = baseStickerSize * sticker.scale * (aspect >= 1 ? 1 / aspect : 1);
      const cx = x + (sticker.x / 100) * w;
      const cy = y + (sticker.y / 100) * h;

      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate((sticker.rotation * Math.PI) / 180);
      ctx.shadowColor = 'rgba(0,0,0,0.28)';
      ctx.shadowBlur = Math.max(4, w * 0.012);
      ctx.shadowOffsetY = Math.max(2, h * 0.006);
      ctx.drawImage(stickerImg, -drawW / 2, -drawH / 2, drawW, drawH);
      ctx.restore();
    } catch {
      // Skip malformed sticker safely
    }
  }

  ctx.restore();
}

export function drawWrappedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number,
  maxLines = 4
): number {
  const paragraphs = text.split(/\n+/);
  const lines: string[] = [];

  for (const para of paragraphs) {
    let line = '';
    for (const ch of Array.from(para)) {
      const testLine = line + ch;
      if (ctx.measureText(testLine).width > maxWidth && line.length > 0) {
        lines.push(line);
        line = ch;
      } else {
        line = testLine;
      }
    }
    if (line) lines.push(line);
  }

  const visibleLines = lines.slice(0, maxLines);
  if (lines.length > maxLines && visibleLines.length > 0) {
    const last = visibleLines[maxLines - 1];
    visibleLines[maxLines - 1] = `${last.slice(0, Math.max(1, last.length - 1))}…`;
  }

  visibleLines.forEach((l, idx) => {
    ctx.fillText(l, x, y + idx * lineHeight);
  });

  return visibleLines.length;
}

export function drawSnowSparkles(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  color = 'rgba(255,255,255,0.65)',
  count = 26
): void {
  ctx.save();
  ctx.fillStyle = color;
  for (let i = 0; i < count; i += 1) {
    // Deterministic pseudo-random spread so exports feel balanced
    const px = (((i * 197 + 43) % 997) / 997) * w;
    const py = (((i * 313 + 71) % 991) / 991) * h;
    const r = 1.6 + ((i * 29) % 5) * 0.7;
    ctx.globalAlpha = 0.25 + ((i * 17) % 6) * 0.1;
    ctx.beginPath();
    ctx.arc(px, py, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}
