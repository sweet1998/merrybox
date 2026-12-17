import { getArtworkById } from '../data/artworks';
import type { AtmosphereId, CardTemplateId, FilterId, StickerInstance, VoucherState } from '../types/studio';
import {
  drawComposedArtwork,
  drawRoundedRectPath,
  drawWrappedText,
} from './canvasHelpers';

export interface CardTextureInput {
  artworkUrl: string;
  artworkSource: 'preset' | 'upload';
  presetId: string;
  filterId: FilterId;
  stickers: StickerInstance[];
  skipStickers?: boolean;
  skipInsideArt?: boolean;
  skipInsideVoucher?: boolean;
  atmosphere?: AtmosphereId;
  cardTemplate: CardTemplateId;
  toName: string;
  fromName: string;
  blessingText: string;
  voucher: VoucherState;
}

interface InsidePalette {
  paperBase: string;
  paperGlow: string;
  paperEdgeTint: string;
  creaseShadow: string;
  hairline: string;
  hairlineSoft: string;
  salutationInk: string;
  bodyInk: string;
  mutedInk: string;
  postmarkInk: string;
  lineRuleInk: string;
  cutoutPaper: string;
  cutoutEdge: string;
  archPaper: string;
  archFoil: string;
  ticketStops: [string, string, string, string];
  ticketInk: string;
  ticketMutedInk: string;
  captionTitle: string;
  captionSub: string;
}

const INSIDE_PALETTES: Record<AtmosphereId, InsidePalette> = {
  aurora: {
    paperBase: '#EEF4FA',
    paperGlow: 'rgba(216, 236, 255, 0.62)',
    paperEdgeTint: 'rgba(116, 152, 200, 0.18)',
    creaseShadow: 'rgba(18, 36, 68, 0.30)',
    hairline: 'rgba(115, 158, 210, 0.56)',
    hairlineSoft: 'rgba(115, 158, 210, 0.24)',
    salutationInk: '#1E3F6B',
    bodyInk: '#19293D',
    mutedInk: 'rgba(48, 86, 132, 0.74)',
    postmarkInk: 'rgba(38, 84, 142, 0.62)',
    lineRuleInk: 'rgba(104, 146, 198, 0.22)',
    cutoutPaper: '#E6EFF8',
    cutoutEdge: '#9BBBE0',
    archPaper: '#F5F9FE',
    archFoil: '#8FB4DC',
    ticketStops: ['#EDF3FB', '#C4D7ED', '#F7FAFF', '#99B7DC'],
    ticketInk: '#1A3459',
    ticketMutedInk: 'rgba(26, 52, 89, 0.7)',
    captionTitle: '#1E3F6B',
    captionSub: 'rgba(48, 86, 132, 0.72)',
  },
  cafe: {
    paperBase: '#FAF4E8',
    paperGlow: 'rgba(255, 234, 192, 0.58)',
    paperEdgeTint: 'rgba(176, 134, 80, 0.16)',
    creaseShadow: 'rgba(54, 30, 12, 0.28)',
    hairline: 'rgba(196, 152, 82, 0.56)',
    hairlineSoft: 'rgba(196, 152, 82, 0.24)',
    salutationInk: '#8C3325',
    bodyInk: '#261C14',
    mutedInk: 'rgba(124, 86, 48, 0.76)',
    postmarkInk: 'rgba(154, 58, 42, 0.62)',
    lineRuleInk: 'rgba(182, 142, 84, 0.22)',
    cutoutPaper: '#F7EFE1',
    cutoutEdge: '#D2AA66',
    archPaper: '#FCF7EE',
    archFoil: '#C89B4E',
    ticketStops: ['#F7DFAA', '#D6A954', '#FFF0C2', '#BA8834'],
    ticketInk: '#4A2B09',
    ticketMutedInk: 'rgba(74, 43, 9, 0.72)',
    captionTitle: '#8C3325',
    captionSub: 'rgba(124, 86, 48, 0.76)',
  },
  market: {
    paperBase: '#F6EFE0',
    paperGlow: 'rgba(255, 228, 178, 0.54)',
    paperEdgeTint: 'rgba(148, 118, 72, 0.18)',
    creaseShadow: 'rgba(42, 26, 10, 0.28)',
    hairline: 'rgba(180, 138, 68, 0.56)',
    hairlineSoft: 'rgba(180, 138, 68, 0.24)',
    salutationInk: '#7E2B25',
    bodyInk: '#221E19',
    mutedInk: 'rgba(106, 82, 52, 0.76)',
    postmarkInk: 'rgba(138, 52, 42, 0.62)',
    lineRuleInk: 'rgba(156, 122, 72, 0.22)',
    cutoutPaper: '#EFE5D0',
    cutoutEdge: '#C29A52',
    archPaper: '#F8F2E4',
    archFoil: '#BE9246',
    ticketStops: ['#F1D592', '#C59642', '#FAE6B2', '#A8782B'],
    ticketInk: '#462808',
    ticketMutedInk: 'rgba(70, 40, 8, 0.72)',
    captionTitle: '#7E2B25',
    captionSub: 'rgba(106, 82, 52, 0.76)',
  },
  velvet: {
    paperBase: '#FAF3E6',
    paperGlow: 'rgba(255, 224, 172, 0.54)',
    paperEdgeTint: 'rgba(138, 68, 56, 0.16)',
    creaseShadow: 'rgba(46, 14, 16, 0.30)',
    hairline: 'rgba(206, 164, 88, 0.62)',
    hairlineSoft: 'rgba(206, 164, 88, 0.26)',
    salutationInk: '#8C1D24',
    bodyInk: '#231616',
    mutedInk: 'rgba(128, 76, 56, 0.76)',
    postmarkInk: 'rgba(148, 34, 42, 0.64)',
    lineRuleInk: 'rgba(194, 152, 82, 0.24)',
    cutoutPaper: '#F5EBDA',
    cutoutEdge: '#D8AF62',
    archPaper: '#FCF7EC',
    archFoil: '#D4AC60',
    ticketStops: ['#F5DB9A', '#CFA049', '#FFF1C6', '#B6832E'],
    ticketInk: '#4B2A08',
    ticketMutedInk: 'rgba(75, 42, 8, 0.72)',
    captionTitle: '#8C1D24',
    captionSub: 'rgba(128, 76, 56, 0.76)',
  },
  newyear: {
    paperBase: '#FFFDF6',
    paperGlow: 'rgba(255, 224, 150, 0.56)',
    paperEdgeTint: 'rgba(182, 46, 36, 0.16)',
    creaseShadow: 'rgba(64, 12, 12, 0.30)',
    hairline: 'rgba(212, 158, 72, 0.62)',
    hairlineSoft: 'rgba(212, 158, 72, 0.28)',
    salutationInk: '#A61C1B',
    bodyInk: '#2B1512',
    mutedInk: 'rgba(140, 91, 50, 0.78)',
    postmarkInk: 'rgba(184, 32, 30, 0.68)',
    lineRuleInk: 'rgba(212, 158, 72, 0.24)',
    cutoutPaper: '#FDF2DE',
    cutoutEdge: '#E0AE56',
    archPaper: '#FFFBF0',
    archFoil: '#D8A24A',
    ticketStops: ['#FCE4A2', '#DA9F3C', '#FFF3CA', '#BE8126'],
    ticketInk: '#4A1809',
    ticketMutedInk: 'rgba(74, 24, 9, 0.74)',
    captionTitle: '#A61C1B',
    captionSub: 'rgba(140, 91, 50, 0.78)',
  },
  birthday: {
    paperBase: '#FFFCFA',
    paperGlow: 'rgba(255, 218, 226, 0.58)',
    paperEdgeTint: 'rgba(214, 126, 150, 0.16)',
    creaseShadow: 'rgba(84, 32, 50, 0.24)',
    hairline: 'rgba(224, 149, 168, 0.58)',
    hairlineSoft: 'rgba(224, 149, 168, 0.26)',
    salutationInk: '#B43354',
    bodyInk: '#3A1E28',
    mutedInk: 'rgba(140, 90, 104, 0.76)',
    postmarkInk: 'rgba(196, 68, 102, 0.64)',
    lineRuleInk: 'rgba(224, 149, 168, 0.22)',
    cutoutPaper: '#FDF0F3',
    cutoutEdge: '#E8A4B6',
    archPaper: '#FFF9FA',
    archFoil: '#DF95A8',
    ticketStops: ['#FBE4EA', '#E8A8BA', '#FFF3F6', '#D4849C'],
    ticketInk: '#541D30',
    ticketMutedInk: 'rgba(84, 29, 48, 0.72)',
    captionTitle: '#B43354',
    captionSub: 'rgba(140, 90, 104, 0.76)',
  },
};

const SERIF_FONT = '"Noto Serif SC", "Songti SC", Georgia, serif';
const DISPLAY_FONT = '"Playfair Display", "Noto Serif SC", Georgia, serif';

function makeOffscreenCanvas(w: number, h: number): {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
} {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('无法创建离屏纹理画布');
  }
  return { canvas, ctx };
}

function drawCottonFiberTexture(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  baseHex = '#FAF5EC'
): void {
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, w, h);

  ctx.save();
  for (let i = 0; i < 650; i += 1) {
    const x = (((i * 197 + 31) % 997) / 997) * w;
    const y = (((i * 317 + 73) % 991) / 991) * h;
    ctx.fillStyle = i % 3 === 0 ? 'rgba(255,255,255,0.42)' : 'rgba(138, 114, 82, 0.055)';
    ctx.fillRect(x, y, 2.2, 2.2);
  }
  ctx.restore();
}

function drawWashiTape(ctx: CanvasRenderingContext2D, x: number, y: number): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate((22 * Math.PI) / 180);
  ctx.fillStyle = 'rgba(232, 201, 138, 0.78)';
  drawRoundedRectPath(ctx, -64, -17, 128, 34, 4);
  ctx.fill();
  ctx.strokeStyle = 'rgba(212, 175, 106, 0.55)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
}

/**
 * Generates a 512x512 procedural cold-pressed cotton paper bump texture
 * so directional studio light reveals realistic fibrous stationery grain.
 */
export function createCottonPaperBumpCanvas(): HTMLCanvasElement {
  const S = 512;
  const { canvas, ctx } = makeOffscreenCanvas(S, S);
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, S, S);

  for (let i = 0; i < 2400; i += 1) {
    const x = (((i * 149 + 19) % 509) / 509) * S;
    const y = (((i * 263 + 47) % 503) / 503) * S;
    const r = 1 + (i % 3);
    ctx.fillStyle = i % 2 === 0 ? 'rgba(225,225,225,0.16)' : 'rgba(40,40,40,0.14)';
    ctx.fillRect(x, y, r, r);
  }
  return canvas;
}

/**
 * Soft radial contact shadow beneath the 3D book on the gallery stage.
 */
export function createSoftShadowCanvas(): HTMLCanvasElement {
  const S = 512;
  const { canvas, ctx } = makeOffscreenCanvas(S, S);
  const grad = ctx.createRadialGradient(S / 2, S / 2, 12, S / 2, S / 2, S * 0.48);
  grad.addColorStop(0, 'rgba(32, 22, 12, 0.34)');
  grad.addColorStop(0.55, 'rgba(32, 22, 12, 0.14)');
  grad.addColorStop(1, 'rgba(32, 22, 12, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, S, S);
  return canvas;
}

function drawPostmarkStamp(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  color = 'rgba(182, 56, 52, 0.72)'
): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate((-12 * Math.PI) / 180);
  ctx.strokeStyle = color;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(0, 0, r - 9, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = color;
  ctx.font = `700 ${Math.round(r * 0.28)}px ${SERIF_FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('DEC 25', 0, -r * 0.14);
  ctx.font = `600 ${Math.round(r * 0.2)}px ${DISPLAY_FONT}`;
  ctx.fillText('WINTER 2026', 0, r * 0.22);
  ctx.restore();
}

/**
 * 1. Front Cover Texture (1024 × 1380)
 * Youthful, borderless full-bleed / Polaroid / Postcard styles with zero double-framing.
 */
export async function renderFrontCoverCanvas(input: CardTextureInput): Promise<HTMLCanvasElement> {
  const W = 1024;
  const H = 1380;
  const { canvas, ctx } = makeOffscreenCanvas(W, H);
  const isUpload = input.artworkSource === 'upload';
  const atmosphere = input.atmosphere ?? 'aurora';
  const coverStickers = input.skipStickers ? [] : input.stickers;

  if (input.cardTemplate === 'foil') {
    await drawComposedArtwork(ctx, {
      artworkUrl: input.artworkUrl,
      filterId: input.filterId,
      stickers: coverStickers,
      x: 0,
      y: 0,
      w: W,
      h: H,
      radius: 0,
    });
    if (isUpload) drawWashiTape(ctx, W - 110, 88);

    // Subtle soft atmospheric vignette only across bottom 17% so edge-to-edge art breathes
    const vigGrad = ctx.createLinearGradient(0, H * 0.78, 0, H);
    vigGrad.addColorStop(0, 'rgba(8, 12, 22, 0)');
    vigGrad.addColorStop(
      1,
      atmosphere === 'aurora' ? 'rgba(8, 16, 30, 0.56)' : 'rgba(20, 14, 10, 0.52)'
    );
    ctx.fillStyle = vigGrad;
    ctx.fillRect(0, H * 0.78, W, H * 0.22);

    const footerColor =
      atmosphere === 'aurora' ? 'rgba(240, 248, 255, 0.94)' : 'rgba(248, 229, 184, 0.94)';
    ctx.save();
    ctx.shadowColor = 'rgba(0, 0, 0, 0.45)';
    ctx.shadowBlur = 14;
    ctx.fillStyle = footerColor;
    ctx.font = `italic 600 42px ${DISPLAY_FONT}`;
    ctx.textAlign = 'center';
    const recipient = input.toName.trim();
    ctx.fillText(recipient ? `Merry Xmas · To ${recipient}` : 'Merry Xmas · 2026', W / 2, H - 72);
    ctx.restore();
  } else if (input.cardTemplate === 'polaroid') {
    drawCottonFiberTexture(ctx, W, H, '#FAF3E7');

    ctx.save();
    ctx.shadowColor = 'rgba(38, 26, 14, 0.14)';
    ctx.shadowBlur = 22;
    ctx.fillStyle = '#FFFFFF';
    drawRoundedRectPath(ctx, 52, 54, W - 104, H - 244, 16);
    ctx.fill();
    ctx.restore();

    await drawComposedArtwork(ctx, {
      artworkUrl: input.artworkUrl,
      filterId: input.filterId,
      stickers: coverStickers,
      x: 62,
      y: 64,
      w: W - 124,
      h: H - 264,
      radius: 12,
    });
    drawWashiTape(ctx, W - 118, 92);

    ctx.fillStyle = atmosphere === 'aurora' ? '#254D7A' : '#B23A36';
    ctx.font = `italic 700 38px ${DISPLAY_FONT}`;
    ctx.textAlign = 'left';
    ctx.fillText('dec.25 · Merry Xmas', 76, H - 96);

    ctx.fillStyle = '#6A5847';
    ctx.font = `500 28px ${SERIF_FONT}`;
    ctx.textAlign = 'right';
    ctx.fillText(input.toName.trim() ? `For ${input.toName.trim()}` : '圣诞快乐呀', W - 76, H - 98);
  } else {
    drawCottonFiberTexture(ctx, W, H, '#FBF6ED');
    ctx.strokeStyle =
      atmosphere === 'aurora' ? 'rgba(130, 175, 225, 0.45)' : 'rgba(212, 175, 106, 0.55)';
    ctx.lineWidth = 2.5;
    drawRoundedRectPath(ctx, 28, 28, W - 56, H - 56, 20);
    ctx.stroke();

    await drawComposedArtwork(ctx, {
      artworkUrl: input.artworkUrl,
      filterId: input.filterId,
      stickers: coverStickers,
      x: 46,
      y: 46,
      w: W - 92,
      h: H - 220,
      radius: 16,
    });
    if (isUpload) drawWashiTape(ctx, W - 106, 76);

    drawPostmarkStamp(
      ctx,
      W - 146,
      H - 102,
      54,
      atmosphere === 'aurora' ? 'rgba(42, 92, 148, 0.72)' : 'rgba(180, 56, 50, 0.74)'
    );

    ctx.fillStyle = atmosphere === 'aurora' ? '#244A75' : '#9E342F';
    ctx.font = `italic 600 36px ${DISPLAY_FONT}`;
    ctx.textAlign = 'left';
    ctx.fillText('Winter Magic', 68, H - 102);

    ctx.fillStyle = '#746250';
    ctx.font = `500 24px ${SERIF_FONT}`;
    ctx.fillText(
      input.toName.trim() ? `致 ${input.toName.trim()} 的冬日来信` : '一封会下雪的冬日明信片',
      68,
      H - 60
    );
  }

  // Spine crease line on left edge
  const spineGrad = ctx.createLinearGradient(0, 0, 24, 0);
  spineGrad.addColorStop(0, 'rgba(16, 12, 8, 0.22)');
  spineGrad.addColorStop(1, 'rgba(16, 12, 8, 0)');
  ctx.fillStyle = spineGrad;
  ctx.fillRect(0, 0, 24, H);

  return canvas;
}

/**
 * 2a. Recessed 3D Shadow-Box Backdrop Canvas (680 × 840)
 */
export async function renderInsideArtCanvas(input: CardTextureInput): Promise<HTMLCanvasElement> {
  const W = 680;
  const H = 840;
  const { canvas, ctx } = makeOffscreenCanvas(W, H);
  const atmosphere = input.atmosphere ?? 'aurora';
  const echoUrl =
    input.artworkSource === 'upload' ? input.artworkUrl : getArtworkById(input.presetId).dataUrl;

  await drawComposedArtwork(ctx, {
    artworkUrl: echoUrl,
    filterId: input.filterId,
    stickers: [],
    x: 0,
    y: 0,
    w: W,
    h: H,
    radius: 0,
  });

  // Soft depth vignette + inner lantern warmth so background feels genuinely recessed behind cutouts
  const vig = ctx.createRadialGradient(W / 2, H * 0.44, W * 0.14, W / 2, H * 0.5, W * 0.74);
  vig.addColorStop(0, atmosphere === 'aurora' ? 'rgba(205, 232, 255, 0.08)' : 'rgba(255, 224, 165, 0.12)');
  vig.addColorStop(0.65, 'rgba(10, 14, 24, 0.08)');
  vig.addColorStop(1, 'rgba(8, 10, 18, 0.34)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, W, H);

  return canvas;
}

function drawFourPointStar(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  outerR: number,
  innerR: number
): void {
  ctx.beginPath();
  for (let i = 0; i < 8; i += 1) {
    const angle = (i * Math.PI) / 4 - Math.PI / 2;
    const r = i % 2 === 0 ? outerR : innerR;
    const px = cx + Math.cos(angle) * r;
    const py = cy + Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

function drawPineSilhouette(
  ctx: CanvasRenderingContext2D,
  cx: number,
  baseY: number,
  width: number,
  height: number,
  fillColor: string,
  edgeColor: string
): void {
  const half = width / 2;
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(cx, baseY - height);
  ctx.lineTo(cx + half * 0.42, baseY - height * 0.62);
  ctx.lineTo(cx + half * 0.24, baseY - height * 0.62);
  ctx.lineTo(cx + half * 0.72, baseY - height * 0.30);
  ctx.lineTo(cx + half * 0.45, baseY - height * 0.30);
  ctx.lineTo(cx + half, baseY);
  ctx.lineTo(cx - half, baseY);
  ctx.lineTo(cx - half * 0.45, baseY - height * 0.30);
  ctx.lineTo(cx - half * 0.72, baseY - height * 0.30);
  ctx.lineTo(cx - half * 0.24, baseY - height * 0.62);
  ctx.lineTo(cx - half * 0.42, baseY - height * 0.62);
  ctx.closePath();

  ctx.shadowColor = 'rgba(10, 14, 24, 0.28)';
  ctx.shadowBlur = 16;
  ctx.shadowOffsetY = 5;
  ctx.fillStyle = fillColor;
  ctx.fill();

  ctx.shadowColor = 'transparent';
  ctx.strokeStyle = edgeColor;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
}

/**
 * 2b. Mid-Depth Die-Cut Paper Scenery Canvas (680 × 840, transparent cutout window)
 */
export function renderInsideMidCutoutCanvas(atmosphere: AtmosphereId = 'aurora'): HTMLCanvasElement {
  const W = 680;
  const H = 840;
  const { canvas, ctx } = makeOffscreenCanvas(W, H);
  const p = INSIDE_PALETTES[atmosphere];

  // Delicate suspended foil crescent & corner stars at upper corners inside window
  ctx.save();
  ctx.fillStyle = p.archFoil;
  ctx.strokeStyle = p.archFoil;
  ctx.lineWidth = 1.6;
  const drawHangingStar = (x: number, y: number, r: number) => {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, y - r);
    ctx.stroke();
    drawFourPointStar(ctx, x, y, r, r * 0.36);
    ctx.fill();
  };
  drawHangingStar(148, 186, 13);
  drawHangingStar(W - 148, 162, 11);
  drawHangingStar(W - 208, 112, 8);
  ctx.restore();

  // Left and right layered pine tree silhouettes framing the window
  drawPineSilhouette(ctx, 84, H - 54, 190, 330, p.cutoutPaper, p.cutoutEdge);
  drawPineSilhouette(ctx, 174, H - 38, 140, 225, p.archPaper, p.cutoutEdge);
  drawPineSilhouette(ctx, W - 82, H - 54, 195, 340, p.cutoutPaper, p.cutoutEdge);
  drawPineSilhouette(ctx, W - 178, H - 38, 136, 215, p.archPaper, p.cutoutEdge);

  // Rolling soft paper snowdrifts along lower edge leaving upper 74% wide open
  ctx.save();
  ctx.shadowColor = 'rgba(10, 16, 28, 0.24)';
  ctx.shadowBlur = 14;
  ctx.shadowOffsetY = -4;
  ctx.fillStyle = p.cutoutPaper;
  ctx.beginPath();
  ctx.moveTo(0, H - 108);
  ctx.bezierCurveTo(W * 0.25, H - 148, W * 0.48, H - 96, W * 0.72, H - 134);
  ctx.bezierCurveTo(W * 0.86, H - 150, W * 0.94, H - 118, W, H - 110);
  ctx.lineTo(W, H);
  ctx.lineTo(0, H);
  ctx.closePath();
  ctx.fill();

  ctx.shadowColor = 'transparent';
  ctx.strokeStyle = p.cutoutEdge;
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = p.archPaper;
  ctx.beginPath();
  ctx.moveTo(0, H - 64);
  ctx.bezierCurveTo(W * 0.3, H - 96, W * 0.62, H - 58, W, H - 92);
  ctx.lineTo(W, H);
  ctx.lineTo(0, H);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = p.hairlineSoft;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.restore();

  return canvas;
}

/**
 * 2c. Foreground 3D Cathedral-Arch Passe-Partout Frame (720 × 888, transparent center cutout)
 */
export function renderInsideArchFrameCanvas(atmosphere: AtmosphereId = 'aurora'): HTMLCanvasElement {
  const W = 720;
  const H = 888;
  const { canvas, ctx } = makeOffscreenCanvas(W, H);
  const p = INSIDE_PALETTES[atmosphere];

  const insetX = 68;
  const bottomY = H - 72;
  const archR = (W - insetX * 2) / 2;
  const archCenterY = 74 + archR;

  const traceArchPath = (pad = 0) => {
    const lx = insetX - pad;
    const rx = W - insetX + pad;
    const by = bottomY + pad;
    const r = archR + pad;
    ctx.beginPath();
    ctx.moveTo(lx, by);
    ctx.lineTo(lx, archCenterY);
    ctx.arc(W / 2, archCenterY, r, Math.PI, 0, false);
    ctx.lineTo(rx, by);
    ctx.closePath();
  };

  // Solid cotton mat outer passe-partout
  ctx.fillStyle = p.archPaper;
  drawRoundedRectPath(ctx, 0, 0, W, H, 18);
  ctx.fill();

  // Fine cotton texture speckles on mat
  ctx.save();
  for (let i = 0; i < 240; i += 1) {
    const fx = (((i * 197 + 31) % 997) / 997) * W;
    const fy = (((i * 317 + 73) % 991) / 991) * H;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.4)' : 'rgba(130, 110, 82, 0.045)';
    ctx.fillRect(fx, fy, 2, 2);
  }
  ctx.restore();

  // Punch out the cathedral arch window
  ctx.save();
  ctx.globalCompositeOperation = 'destination-out';
  traceArchPath(0);
  ctx.fill();
  ctx.restore();

  // Bevel shadow & crisp metallic foil trim around the arch aperture
  ctx.save();
  ctx.strokeStyle = p.archFoil;
  ctx.lineWidth = 3;
  traceArchPath(-2);
  ctx.stroke();

  ctx.strokeStyle = p.hairlineSoft;
  ctx.lineWidth = 1.6;
  traceArchPath(14);
  ctx.stroke();

  // Subtle corner spandrel stars at upper left & right corners of mat
  ctx.fillStyle = p.archFoil;
  drawFourPointStar(ctx, 56, 60, 11, 4);
  ctx.fill();
  drawFourPointStar(ctx, W - 56, 60, 11, 4);
  ctx.fill();

  // Fine outer frame border
  ctx.strokeStyle = p.hairline;
  ctx.lineWidth = 2;
  drawRoundedRectPath(ctx, 6, 6, W - 12, H - 12, 16);
  ctx.stroke();
  ctx.restore();

  return canvas;
}

function drawEditorialPaperBackground(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  p: InsidePalette,
  side: 'left' | 'right'
): void {
  drawCottonFiberTexture(ctx, w, h, p.paperBase);

  // Soft interior ambient reading light across center of spread
  const glow = ctx.createRadialGradient(
    side === 'left' ? w * 0.62 : w * 0.38,
    h * 0.42,
    w * 0.08,
    w * 0.5,
    h * 0.48,
    w * 0.78
  );
  glow.addColorStop(0, p.paperGlow);
  glow.addColorStop(0.7, 'rgba(255, 255, 255, 0)');
  glow.addColorStop(1, p.paperEdgeTint);
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, w, h);

  // Spine binding crease shadow (rich depth near the fold)
  const crease =
    side === 'left'
      ? ctx.createLinearGradient(w - 92, 0, w, 0)
      : ctx.createLinearGradient(0, 0, 92, 0);
  if (side === 'left') {
    crease.addColorStop(0, 'rgba(0, 0, 0, 0)');
    crease.addColorStop(0.6, 'rgba(0, 0, 0, 0.06)');
    crease.addColorStop(1, p.creaseShadow);
    ctx.fillStyle = crease;
    ctx.fillRect(w - 92, 0, 92, h);
  } else {
    crease.addColorStop(0, p.creaseShadow);
    crease.addColorStop(0.4, 'rgba(0, 0, 0, 0.06)');
    crease.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = crease;
    ctx.fillRect(0, 0, 92, h);
  }
}

function drawEngravedCornerFrame(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  p: InsidePalette
): void {
  ctx.save();
  ctx.strokeStyle = p.hairline;
  ctx.lineWidth = 2;
  ctx.strokeRect(52, 52, w - 104, h - 104);

  ctx.strokeStyle = p.hairlineSoft;
  ctx.lineWidth = 1.2;
  ctx.strokeRect(64, 64, w - 128, h - 128);

  ctx.fillStyle = p.hairline;
  const corners: Array<[number, number]> = [
    [52, 52],
    [w - 52, 52],
    [52, h - 52],
    [w - 52, h - 52],
  ];
  corners.forEach(([cx, cy]) => {
    drawFourPointStar(ctx, cx, cy, 10, 3.6);
    ctx.fill();
  });
  ctx.restore();
}

function drawStationeryPostmark(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  inkColor: string
): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate((-11 * Math.PI) / 180);
  ctx.strokeStyle = inkColor;
  ctx.fillStyle = inkColor;

  const r = 46;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.stroke();

  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.arc(0, 0, r - 8, 0, Math.PI * 2);
  ctx.stroke();

  drawFourPointStar(ctx, 0, -16, 7, 2.5);
  ctx.fill();

  ctx.font = `700 13px ${SERIF_FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('NOEL · 2026', 0, 3);
  ctx.font = `600 11px ${DISPLAY_FONT}`;
  ctx.fillText('DEC 25', 0, 20);

  // Wavy postal cancellation lines trailing right
  ctx.lineWidth = 1.4;
  for (let row = -1; row <= 1; row += 1) {
    const ly = row * 12;
    ctx.beginPath();
    ctx.moveTo(r + 6, ly);
    ctx.bezierCurveTo(r + 22, ly - 5, r + 38, ly + 5, r + 56, ly);
    ctx.stroke();
  }
  ctx.restore();
}

function drawVoucherTicketOnCtx(
  ctx: CanvasRenderingContext2D,
  input: CardTextureInput,
  x: number,
  y: number,
  w: number,
  h: number
): void {
  const p = INSIDE_PALETTES[input.atmosphere ?? 'aurora'];
  const notchR = Math.round(h * 0.13);
  const stubX = x + Math.round(w * 0.175);

  const traceTicketShape = () => {
    ctx.beginPath();
    ctx.moveTo(x + 14, y);
    ctx.lineTo(x + w - 14, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + 14);
    ctx.lineTo(x + w, y + h / 2 - notchR);
    ctx.arc(x + w, y + h / 2, notchR, -Math.PI / 2, Math.PI / 2, true);
    ctx.lineTo(x + w, y + h - 14);
    ctx.quadraticCurveTo(x + w, y + h, x + w - 14, y + h);
    ctx.lineTo(x + 14, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - 14);
    ctx.lineTo(x, y + h / 2 + notchR);
    ctx.arc(x, y + h / 2, notchR, Math.PI / 2, -Math.PI / 2, true);
    ctx.lineTo(x, y + 14);
    ctx.quadraticCurveTo(x, y, x + 14, y);
    ctx.closePath();
  };

  ctx.save();
  // Soft physical lift shadow
  ctx.shadowColor = 'rgba(12, 16, 26, 0.24)';
  ctx.shadowBlur = 18;
  ctx.shadowOffsetY = 6;

  const foilGrad = ctx.createLinearGradient(x, y, x + w, y + h);
  foilGrad.addColorStop(0, p.ticketStops[0]);
  foilGrad.addColorStop(0.38, p.ticketStops[1]);
  foilGrad.addColorStop(0.7, p.ticketStops[2]);
  foilGrad.addColorStop(1, p.ticketStops[3]);
  ctx.fillStyle = foilGrad;
  traceTicketShape();
  ctx.fill();

  // Diagonal specular metallic gleam band
  ctx.shadowColor = 'transparent';
  ctx.save();
  traceTicketShape();
  ctx.clip();
  const sheen = ctx.createLinearGradient(x + w * 0.15, y, x + w * 0.65, y + h);
  sheen.addColorStop(0, 'rgba(255, 255, 255, 0)');
  sheen.addColorStop(0.45, 'rgba(255, 255, 255, 0.28)');
  sheen.addColorStop(0.55, 'rgba(255, 255, 255, 0.08)');
  sheen.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = sheen;
  ctx.fillRect(x, y, w, h);
  ctx.restore();

  // Crisp inner hairline border
  ctx.strokeStyle = p.ticketMutedInk;
  ctx.lineWidth = 1.6;
  traceTicketShape();
  ctx.stroke();

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
  ctx.lineWidth = 1.2;
  ctx.strokeRect(x + 14, y + 14, w - 28, h - 28);

  // Perforated vertical stub tear line
  ctx.save();
  ctx.setLineDash([7, 7]);
  ctx.strokeStyle = p.ticketMutedInk;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(stubX, y + 18);
  ctx.lineTo(stubX, y + h - 18);
  ctx.stroke();
  ctx.restore();

  // Stub vertical serial label
  ctx.save();
  ctx.translate(x + Math.round((stubX - x) / 2), y + h / 2);
  ctx.rotate(-Math.PI / 2);
  ctx.fillStyle = p.ticketMutedInk;
  ctx.font = `600 18px ${DISPLAY_FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('NO. 2026', 0, 0);
  ctx.restore();

  // Main ticket editorial typography
  const bodyCenterX = stubX + (x + w - stubX) / 2;
  ctx.fillStyle = p.ticketMutedInk;
  ctx.font = `600 18px ${DISPLAY_FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('WINTER KEEPSAKE · ADMIT ONE', bodyCenterX, y + h * 0.26);

  ctx.fillStyle = p.ticketInk;
  ctx.font = `700 38px ${SERIF_FONT}`;
  ctx.fillText(input.voucher.title || '圣诞心意兑换券', bodyCenterX, y + h * 0.54);

  ctx.fillStyle = p.ticketMutedInk;
  ctx.font = `600 20px ${SERIF_FONT}`;
  ctx.fillText('✦ 轻点抽开刮金箔 ✦', bodyCenterX, y + h * 0.80);

  ctx.restore();
}

/**
 * 2d. Standalone Physical 3D Foil Keepsake Ticket Canvas (760 × 270, transparent corners & notches)
 */
export function renderVoucherTicketCanvas(input: CardTextureInput): HTMLCanvasElement {
  const W = 760;
  const H = 270;
  const { canvas, ctx } = makeOffscreenCanvas(W, H);
  drawVoucherTicketOnCtx(ctx, input, 16, 14, W - 32, H - 28);
  return canvas;
}

/**
 * 2. Inside Left Page Texture (1024 × 1380)
 */
export async function renderInsideLeftCanvas(input: CardTextureInput): Promise<HTMLCanvasElement> {
  const W = 1024;
  const H = 1380;
  const { canvas, ctx } = makeOffscreenCanvas(W, H);
  const p = INSIDE_PALETTES[input.atmosphere ?? 'aurora'];

  drawEditorialPaperBackground(ctx, W, H, p, 'left');
  drawEngravedCornerFrame(ctx, W, H, p);

  ctx.fillStyle = p.mutedInk;
  ctx.font = `600 24px ${DISPLAY_FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText('✦   WINTER 2026   ✦', W / 2, 134);

  if (input.skipInsideArt) {
    // Soft recessed shadow-box aperture wall behind the 4-layer 3D pop-up shadow box
    ctx.save();
    ctx.fillStyle = 'rgba(12, 18, 28, 0.08)';
    drawRoundedRectPath(ctx, 162, 196, 700, 860, 18);
    ctx.fill();
    ctx.strokeStyle = p.hairline;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
  } else {
    const art = await renderInsideArtCanvas(input);
    const mid = renderInsideMidCutoutCanvas(input.atmosphere ?? 'aurora');
    const arch = renderInsideArchFrameCanvas(input.atmosphere ?? 'aurora');
    ctx.save();
    drawRoundedRectPath(ctx, 172, 206, 680, 840, 14);
    ctx.clip();
    ctx.drawImage(art, 172, 206, 680, 840);
    ctx.drawImage(mid, 172, 206, 680, 840);
    ctx.drawImage(arch, 162, 194, 700, 864);
    ctx.restore();
  }

  ctx.fillStyle = p.captionTitle;
  ctx.font = `600 32px ${SERIF_FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText('冬日来信 · 见字如面', W / 2, 1166);

  ctx.fillStyle = p.captionSub;
  ctx.font = `italic 500 23px ${DISPLAY_FONT}`;
  ctx.fillText('Warm wishes for a magical winter', W / 2, 1218);

  return canvas;
}

/**
 * 3. Inside Right Page Texture (1024 × 1380)
 * Editorial bespoke stationery layout with zero web-UI cards/pills.
 */
export function renderInsideRightCanvas(input: CardTextureInput): HTMLCanvasElement {
  const W = 1024;
  const H = 1380;
  const { canvas, ctx } = makeOffscreenCanvas(W, H);
  const p = INSIDE_PALETTES[input.atmosphere ?? 'aurora'];

  drawEditorialPaperBackground(ctx, W, H, p, 'right');
  drawEngravedCornerFrame(ctx, W, H, p);

  // Top-right vintage cancellation postmark + serif date
  drawStationeryPostmark(ctx, W - 204, 168, p.postmarkInk);
  ctx.fillStyle = p.mutedInk;
  ctx.font = `600 21px ${DISPLAY_FONT}`;
  ctx.textAlign = 'right';
  ctx.fillText('DEC 25, 2026', W - 122, 242);

  // Salutation
  ctx.fillStyle = p.salutationInk;
  ctx.font = `italic 700 50px ${DISPLAY_FONT}`;
  ctx.textAlign = 'left';
  ctx.fillText(`Dear ${input.toName.trim() || 'Friend'},`, 124, 188);

  // Tapered hairline rule under salutation
  const divGrad = ctx.createLinearGradient(124, 0, 740, 0);
  divGrad.addColorStop(0, p.hairline);
  divGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = divGrad;
  ctx.fillRect(124, 226, 616, 2);

  // Ruled stationery baselines + letter body
  const firstLineY = 330;
  const lineSpacing = 76;
  const maxLines = input.voucher.enabled ? 6 : 8;
  ctx.save();
  ctx.strokeStyle = p.lineRuleInk;
  ctx.lineWidth = 1.6;
  for (let i = 0; i < maxLines; i += 1) {
    const ruleY = firstLineY + 16 + i * lineSpacing;
    ctx.beginPath();
    ctx.moveTo(124, ruleY);
    ctx.lineTo(W - 124, ruleY);
    ctx.stroke();
  }
  ctx.restore();

  ctx.fillStyle = p.bodyInk;
  ctx.font = `500 40px ${SERIF_FONT}`;
  ctx.textAlign = 'left';
  drawWrappedText(ctx, input.blessingText, 124, firstLineY, W - 248, lineSpacing, maxLines);

  // Handwritten signature row + embossed micro star seal
  const sigY = input.voucher.enabled ? 878 : 1146;
  ctx.save();
  ctx.fillStyle = p.hairline;
  drawFourPointStar(ctx, 146, sigY - 12, 12, 4.2);
  ctx.fill();
  ctx.restore();

  ctx.fillStyle = p.salutationInk;
  ctx.font = `italic 600 36px ${DISPLAY_FONT}`;
  ctx.textAlign = 'right';
  ctx.fillText(`— ${input.fromName.trim() || 'MerryBox'}`, W - 124, sigY);

  // Keepsake Voucher Slot (or 2D fallback ticket)
  if (input.voucher.enabled) {
    if (input.skipInsideVoucher) {
      // Realistic paper pocket tuck slit on lower-right page where the 3D foil ticket rests
      ctx.save();
      const slitGrad = ctx.createLinearGradient(0, 1230, 0, 1272);
      slitGrad.addColorStop(0, 'rgba(0, 0, 0, 0.16)');
      slitGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = slitGrad;
      ctx.beginPath();
      ctx.moveTo(148, 1248);
      ctx.quadraticCurveTo(W / 2, 1226, W - 148, 1254);
      ctx.lineTo(W - 148, 1274);
      ctx.lineTo(148, 1268);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = p.hairline;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(144, 1248);
      ctx.quadraticCurveTo(W / 2, 1224, W - 144, 1254);
      ctx.stroke();

      ctx.fillStyle = p.mutedInk;
      ctx.font = `600 18px ${DISPLAY_FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText('KEEPSAKE VOUCHER · 轻点抽取', W / 2, 1286);
      ctx.restore();
    } else {
      ctx.save();
      ctx.translate(W / 2, 1138);
      ctx.rotate((-2.6 * Math.PI) / 180);
      drawVoucherTicketOnCtx(ctx, input, -368, -124, 736, 248);
      ctx.restore();
    }
  }

  return canvas;
}
