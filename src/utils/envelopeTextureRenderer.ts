import type { EnvelopeStyleId } from '../types/studio';

export interface EnvelopeTextureInput {
  style: EnvelopeStyleId;
  toName: string;
  fromName: string;
}

interface CraftPalette {
  body: string;
  bodyDeep: string;
  flap: string;
  flapDeep: string;
  liner: string;
  foil: string;
  foilSoft: string;
  ink: string;
  inkMuted: string;
  stampBg: string;
  stampAccent: string;
  shadowTint: string;
}

const ENVELOPE_CRAFT_PALETTES: Record<EnvelopeStyleId, CraftPalette> = {
  'ice-aurora': {
    body: '#7F9FBF',
    bodyDeep: '#6585A6',
    flap: '#6D8FB1',
    flapDeep: '#507294',
    liner: '#1E3C5C',
    foil: '#E8F3FF',
    foilSoft: 'rgba(232, 243, 255, 0.52)',
    ink: '#F2F8FF',
    inkMuted: 'rgba(232, 244, 255, 0.72)',
    stampBg: '#EEF6FF',
    stampAccent: '#2B5B8C',
    shadowTint: 'rgba(12, 26, 46, 0.34)',
  },
  'ivory-crimson': {
    body: '#F4ECDD',
    bodyDeep: '#E2D2BA',
    flap: '#EBDEC9',
    flapDeep: '#D1BC9D',
    liner: '#8E1F1D',
    foil: '#B88D44',
    foilSoft: 'rgba(184, 141, 68, 0.45)',
    ink: '#4D2C1D',
    inkMuted: 'rgba(92, 56, 38, 0.72)',
    stampBg: '#FFFDF7',
    stampAccent: '#B5332E',
    shadowTint: 'rgba(84, 54, 28, 0.24)',
  },
  'pine-gold': {
    body: '#1B4938',
    bodyDeep: '#123326',
    flap: '#184232',
    flapDeep: '#0E2B20',
    liner: '#8F6F2D',
    foil: '#F0D28B',
    foilSoft: 'rgba(240, 210, 139, 0.5)',
    ink: '#FFF4DC',
    inkMuted: 'rgba(245, 223, 176, 0.75)',
    stampBg: '#FAF1DD',
    stampAccent: '#1B4938',
    shadowTint: 'rgba(5, 16, 11, 0.42)',
  },
  'burgundy-velvet': {
    body: '#831D27',
    bodyDeep: '#5F1018',
    flap: '#741620',
    flapDeep: '#4B0A11',
    liner: '#3B090E',
    foil: '#F3D79A',
    foilSoft: 'rgba(243, 215, 154, 0.5)',
    ink: '#FFF2E0',
    inkMuted: 'rgba(245, 222, 188, 0.74)',
    stampBg: '#FFF6E8',
    stampAccent: '#831D27',
    shadowTint: 'rgba(20, 4, 6, 0.44)',
  },
};

const SERIF_FONT = '"Noto Serif SC", "Songti SC", Georgia, serif';
const DISPLAY_FONT = '"Playfair Display", "Noto Serif SC", Georgia, serif';

function makeCanvas(w: number, h: number): {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
} {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('无法创建信封纹理画布');
  return { canvas, ctx };
}

function drawCottonLinenGrain(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  isLight: boolean
): void {
  // Fine deterministic cotton fibers
  for (let i = 0; i < 650; i += 1) {
    const x = ((i * 197) % w) + ((i * 13) % 7);
    const y = ((i * 313) % h) + ((i * 17) % 5);
    const len = 6 + (i % 9);
    const angle = ((i * 47) % 314) / 100;
    ctx.strokeStyle =
      i % 2 === 0
        ? isLight
          ? 'rgba(130, 102, 68, 0.055)'
          : 'rgba(255, 255, 255, 0.045)'
        : isLight
          ? 'rgba(255, 255, 255, 0.16)'
          : 'rgba(0, 0, 0, 0.06)';
    ctx.lineWidth = 0.85;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(angle) * len, y + Math.sin(angle) * len);
    ctx.stroke();
  }

  // Subtle diagonal linen weave hairlines
  ctx.save();
  ctx.strokeStyle = isLight ? 'rgba(120, 92, 60, 0.03)' : 'rgba(255, 255, 255, 0.028)';
  ctx.lineWidth = 1;
  for (let d = -h; d < w + h; d += 18) {
    ctx.beginPath();
    ctx.moveTo(d, 0);
    ctx.lineTo(d + h * 0.6, h);
    ctx.stroke();
  }
  ctx.restore();
}

function drawFourPointSparkle(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  color: string
): void {
  ctx.save();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(cx, cy - r);
  ctx.quadraticCurveTo(cx + r * 0.2, cy - r * 0.2, cx + r, cy);
  ctx.quadraticCurveTo(cx + r * 0.2, cy + r * 0.2, cx, cy + r);
  ctx.quadraticCurveTo(cx - r * 0.2, cy + r * 0.2, cx - r, cy);
  ctx.quadraticCurveTo(cx - r * 0.2, cy - r * 0.2, cx, cy - r);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export function renderEnvelopeFrontCanvas(input: EnvelopeTextureInput): HTMLCanvasElement {
  const W = 1024;
  const H = 700;
  const { canvas, ctx } = makeCanvas(W, H);
  const pal = ENVELOPE_CRAFT_PALETTES[input.style];
  const isLight = input.style === 'ivory-crimson';

  // Base cotton gradient
  const baseGrad = ctx.createLinearGradient(0, 0, W, H);
  baseGrad.addColorStop(0, pal.body);
  baseGrad.addColorStop(1, pal.bodyDeep);
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, W, H);

  drawCottonLinenGrain(ctx, W, H, isLight);

  // Subtle side pocket folds
  ctx.fillStyle = isLight ? 'rgba(165, 134, 96, 0.08)' : 'rgba(0, 0, 0, 0.08)';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(360, 355);
  ctx.lineTo(0, H);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(W, 0);
  ctx.lineTo(W - 360, 355);
  ctx.lineTo(W, H);
  ctx.closePath();
  ctx.fill();

  // Folded bottom-pocket overlap shading
  const bottomGrad = ctx.createLinearGradient(0, 330, 0, H);
  bottomGrad.addColorStop(0, isLight ? 'rgba(255, 253, 248, 0.24)' : 'rgba(255, 255, 255, 0.09)');
  bottomGrad.addColorStop(1, isLight ? 'rgba(155, 124, 86, 0.14)' : 'rgba(0, 0, 0, 0.14)');
  ctx.fillStyle = bottomGrad;
  ctx.beginPath();
  ctx.moveTo(0, H);
  ctx.lineTo(W / 2, 330);
  ctx.lineTo(W, H);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = pal.foilSoft;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, H);
  ctx.lineTo(W / 2, 330);
  ctx.lineTo(W, H);
  ctx.stroke();

  // Soft cast shadow under closed V-flap tip (0,0 -> 512,420 -> 1024,0)
  ctx.save();
  ctx.fillStyle = pal.shadowTint;
  ctx.filter = 'blur(14px)';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(W, 0);
  ctx.lineTo(W / 2, 438);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Delicate metallic double hairline inset border
  ctx.strokeStyle = pal.foilSoft;
  ctx.lineWidth = 2;
  ctx.strokeRect(24, 24, W - 48, H - 48);
  ctx.lineWidth = 1;
  ctx.strokeRect(32, 32, W - 64, H - 64);

  drawFourPointSparkle(ctx, 44, H - 44, 9, pal.foil);
  drawFourPointSparkle(ctx, W - 44, H - 44, 9, pal.foil);

  // Lower-left visible calligraphy address zone (guaranteed below closed V-flap & wax seal)
  const displayTo = input.toName.trim() || 'Someone Special';
  const displayFrom = input.fromName.trim() || 'MERRYBOX';

  ctx.save();
  ctx.fillStyle = pal.ink;
  ctx.font = `italic 600 40px ${DISPLAY_FONT}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(`To ${displayTo}`, 66, 588, 520);

  ctx.strokeStyle = pal.foilSoft;
  ctx.setLineDash([5, 5]);
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(66, 604);
  ctx.lineTo(410, 604);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.fillStyle = pal.inkMuted;
  ctx.font = `600 15px ${SERIF_FONT}`;
  ctx.fillText(`FROM  ${displayFrom.toUpperCase()}`, 68, 634, 480);
  ctx.restore();

  // Lower-right scalloped Christmas postage stamp + vintage postmark
  const sx = 835;
  const sy = 480;
  const sw = 120;
  const sh = 148;

  ctx.save();
  ctx.fillStyle = pal.shadowTint;
  ctx.fillRect(sx + 4, sy + 5, sw, sh);

  // Stamp scalloped paper body
  ctx.fillStyle = pal.stampBg;
  ctx.beginPath();
  ctx.rect(sx, sy, sw, sh);
  ctx.fill();

  // Perforated notch cutouts around perimeter
  ctx.fillStyle = pal.bodyDeep;
  const toothStep = 14;
  for (let px = sx + 7; px < sx + sw; px += toothStep) {
    ctx.beginPath();
    ctx.arc(px, sy, 4, 0, Math.PI * 2);
    ctx.arc(px, sy + sh, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  for (let py = sy + 7; py < sy + sh; py += toothStep) {
    ctx.beginPath();
    ctx.arc(sx, py, 4, 0, Math.PI * 2);
    ctx.arc(sx + sw, py, 4, 0, Math.PI * 2);
    ctx.fill();
  }

  // Stamp inner engraving
  ctx.strokeStyle = pal.stampAccent;
  ctx.lineWidth = 2;
  ctx.strokeRect(sx + 10, sy + 10, sw - 20, sh - 20);
  ctx.lineWidth = 0.9;
  ctx.strokeRect(sx + 14, sy + 14, sw - 28, sh - 28);

  drawFourPointSparkle(ctx, sx + sw / 2, sy + 64, 22, pal.stampAccent);
  drawFourPointSparkle(ctx, sx + sw / 2 - 22, sy + 42, 7, pal.stampAccent);
  drawFourPointSparkle(ctx, sx + sw / 2 + 22, sy + 42, 7, pal.stampAccent);

  ctx.fillStyle = pal.stampAccent;
  ctx.textAlign = 'center';
  ctx.font = `700 13px ${DISPLAY_FONT}`;
  ctx.fillText('NOEL · 2026', sx + sw / 2, sy + 108);
  ctx.font = `700 15px ${SERIF_FONT}`;
  ctx.fillText('DEC 25', sx + sw / 2, sy + 128);
  ctx.restore();

  // Vintage circular ink postmark overlapping left edge of stamp
  ctx.save();
  ctx.translate(sx - 18, sy + 76);
  ctx.rotate(-0.18);
  ctx.strokeStyle = isLight ? 'rgba(130, 42, 36, 0.42)' : 'rgba(255, 244, 220, 0.36)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(0, 0, 44, 0, Math.PI * 2);
  ctx.stroke();
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(0, 0, 36, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = isLight ? 'rgba(130, 42, 36, 0.48)' : 'rgba(255, 244, 220, 0.42)';
  ctx.textAlign = 'center';
  ctx.font = `700 9px ${DISPLAY_FONT}`;
  ctx.fillText('NORTH POLE', 0, -14);
  ctx.font = `700 10px ${SERIF_FONT}`;
  ctx.fillText('12 · 25', 0, 4);
  ctx.font = `600 8px ${DISPLAY_FONT}`;
  ctx.fillText('CHRISTMAS POST', 0, 20);

  // Cancellation wave lines
  ctx.beginPath();
  for (let row = -12; row <= 12; row += 12) {
    ctx.moveTo(32, row);
    ctx.bezierCurveTo(50, row - 6, 66, row + 6, 84, row);
  }
  ctx.stroke();
  ctx.restore();

  return canvas;
}

export function renderEnvelopeFlapCanvas(input: EnvelopeTextureInput): HTMLCanvasElement {
  const W = 1024;
  const H = 440;
  const { canvas, ctx } = makeCanvas(W, H);
  const pal = ENVELOPE_CRAFT_PALETTES[input.style];
  const isLight = input.style === 'ivory-crimson';

  const flapGrad = ctx.createLinearGradient(0, 0, 0, H);
  flapGrad.addColorStop(0, pal.flap);
  flapGrad.addColorStop(1, pal.flapDeep);
  ctx.fillStyle = flapGrad;
  ctx.fillRect(0, 0, W, H);

  drawCottonLinenGrain(ctx, W, H, isLight);

  // Inset double metallic V-flap borders matching triangle (0,0 -> 512,440 -> 1024,0)
  ctx.strokeStyle = pal.foil;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(26, 0);
  ctx.lineTo(W / 2, H - 22);
  ctx.lineTo(W - 26, 0);
  ctx.stroke();

  ctx.strokeStyle = pal.foilSoft;
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(42, 0);
  ctx.lineTo(W / 2, H - 36);
  ctx.lineTo(W - 42, 0);
  ctx.stroke();

  // Delicate foil top edge rule + center sparkle ornament near flap tip
  ctx.beginPath();
  ctx.moveTo(26, 12);
  ctx.lineTo(W - 26, 12);
  ctx.stroke();

  drawFourPointSparkle(ctx, W / 2, 54, 10, pal.foilSoft);
  drawFourPointSparkle(ctx, W / 2, H - 64, 9, pal.foil);

  return canvas;
}

export function renderEnvelopeLinerCanvas(input: EnvelopeTextureInput): HTMLCanvasElement {
  const W = 1024;
  const H = 700;
  const { canvas, ctx } = makeCanvas(W, H);
  const pal = ENVELOPE_CRAFT_PALETTES[input.style];

  const grad = ctx.createRadialGradient(W / 2, H / 2, 60, W / 2, H / 2, W * 0.65);
  grad.addColorStop(0, pal.liner);
  grad.addColorStop(1, pal.flapDeep);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  // Repeating Art Deco gold/silver diamond lattice + corner micro-stars
  const stepX = 76;
  const stepY = 58;
  ctx.strokeStyle = pal.foilSoft;
  ctx.lineWidth = 1.2;

  for (let row = -1; row <= Math.ceil(H / stepY) + 1; row += 1) {
    for (let col = -1; col <= Math.ceil(W / stepX) + 1; col += 1) {
      const cx = col * stepX + (row % 2 === 0 ? 0 : stepX / 2);
      const cy = row * stepY;

      ctx.beginPath();
      ctx.moveTo(cx, cy - stepY * 0.44);
      ctx.lineTo(cx + stepX * 0.44, cy);
      ctx.lineTo(cx, cy + stepY * 0.44);
      ctx.lineTo(cx - stepX * 0.44, cy);
      ctx.closePath();
      ctx.stroke();

      if ((row + col) % 2 === 0) {
        drawFourPointSparkle(ctx, cx, cy, 5.5, pal.foilSoft);
      }
    }
  }

  return canvas;
}
