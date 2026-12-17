import QRCode from 'qrcode';
import { getArtworkById } from '../data/artworks';
import { resolveAtmosphere } from '../data/atmosphere';
import { getOccasionPack } from '../data/occasions';
import { MOCKUP_SPECS } from '../components/previews/MerchMockupPreview';
import type { ExportResult, StudioState } from '../types/studio';
import {
  drawComposedArtwork,
  drawImageCover,
  drawRoundedRectPath,
  drawSnowSparkles,
  drawWrappedText,
  loadImage,
} from './canvasHelpers';

const SERIF_FONT = '"Noto Serif SC", "Songti SC", Georgia, serif';
const DISPLAY_FONT = '"Playfair Display", "Noto Serif SC", Georgia, serif';
const SANS_FONT = '"Noto Sans SC", "PingFang SC", sans-serif';

export function resolveArtworkUrl(state: StudioState): string {
  if (state.artworkSource === 'upload' && state.uploadedDataUrl) {
    return state.uploadedDataUrl;
  }
  return getArtworkById(state.presetId).dataUrl;
}

function createCanvas(width: number, height: number): {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
} {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('当前浏览器不支持 Canvas 渲染');
  }
  return { canvas, ctx };
}

function drawCottonPaperGrain(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number): void {
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  for (let i = 0; i < 420; i += 1) {
    const px = x + (((i * 173 + 29) % 997) / 997) * w;
    const py = y + (((i * 281 + 61) % 991) / 991) * h;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(130, 108, 78, 0.05)' : 'rgba(255, 255, 255, 0.25)';
    ctx.fillRect(px, py, 2, 2);
  }
  ctx.restore();
}

function drawCenteredWrappedLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  cx: number,
  centerY: number,
  maxWidth: number,
  lineHeight: number,
  maxLines = 2
): void {
  const words = Array.from(text.trim());
  const lines: string[] = [];
  let current = '';
  for (const ch of words) {
    if (ch === '\n') {
      if (current) lines.push(current);
      current = '';
      continue;
    }
    const test = current + ch;
    if (ctx.measureText(test).width > maxWidth && current.length > 0) {
      lines.push(current);
      current = ch;
    } else {
      current = test;
    }
  }
  if (current) lines.push(current);

  const visible = lines.slice(0, maxLines);
  const totalH = (visible.length - 1) * lineHeight;
  const startY = centerY - totalH / 2;
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  visible.forEach((line, idx) => {
    ctx.fillText(line, cx, startY + idx * lineHeight);
  });
  ctx.restore();
}

function drawNoelPostmark(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  color: string,
  topText = 'NOEL',
  bottomText = '12.25'
): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate((-10 * Math.PI) / 180);
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.globalAlpha = 0.78;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(0, 0, r - 7, 0, Math.PI * 2);
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `700 ${Math.round(r * 0.31)}px ${SANS_FONT}`;
  ctx.fillText(topText, 0, -r * 0.16);
  ctx.font = `600 ${Math.round(r * 0.27)}px ${SANS_FONT}`;
  ctx.fillText(bottomText, 0, r * 0.2);
  ctx.restore();
}

/**
 * 1. Greeting Card HD Exporter (1080 × 1560 — Plan A Top-Fold Card + Revealed Voucher)
 */
export async function exportGreetingCard(state: StudioState): Promise<ExportResult> {
  const W = 1080;
  const H = 1560;
  const { canvas, ctx } = createCanvas(W, H);
  const artworkUrl = resolveArtworkUrl(state);
  const pack = getOccasionPack(state.occasionId);
  const atmosphere = resolveAtmosphere(state.artworkSource, state.presetId, state.occasionId);
  const { toName, fromName, text } = state.blessing;

  const themes = {
    aurora: {
      bgTop: '#0B1628',
      bgBot: '#142D46',
      paper: '#F4F8FD',
      border: 'rgba(124, 163, 209, 0.55)',
      matBorder: 'rgba(210, 228, 248, 0.88)',
      ink: '#1A293D',
      accent: '#1E3F6B',
      muted: '#4B6F99',
      sparkle: '#E8F2FF',
    },
    cafe: {
      bgTop: '#4A2B18',
      bgBot: '#29150A',
      paper: '#FCF6EB',
      border: 'rgba(200, 155, 78, 0.55)',
      matBorder: 'rgba(231, 203, 160, 0.88)',
      ink: '#261C14',
      accent: '#8C3325',
      muted: '#7C5A38',
      sparkle: '#FFE4A8',
    },
    market: {
      bgTop: '#0E221B',
      bgBot: '#1B362A',
      paper: '#FAF4E8',
      border: 'rgba(186, 144, 70, 0.55)',
      matBorder: 'rgba(225, 198, 142, 0.88)',
      ink: '#221E19',
      accent: '#7E2B25',
      muted: '#6D5538',
      sparkle: '#FFE2A6',
    },
    velvet: {
      bgTop: '#2E0A10',
      bgBot: '#160508',
      paper: '#FCF6EB',
      border: 'rgba(212, 170, 94, 0.58)',
      matBorder: 'rgba(230, 199, 141, 0.88)',
      ink: '#231616',
      accent: '#8C1D24',
      muted: '#7C4D3B',
      sparkle: '#FFD99C',
    },
    newyear: {
      bgTop: '#5E0E14',
      bgBot: '#290408',
      paper: '#FFFDF6',
      border: 'rgba(212, 158, 72, 0.58)',
      matBorder: 'rgba(235, 195, 117, 0.90)',
      ink: '#2B1512',
      accent: '#A61C1B',
      muted: '#8C5B32',
      sparkle: '#FFE499',
    },
    birthday: {
      bgTop: '#FCE3E8',
      bgBot: '#F2C9D4',
      paper: '#FFFCFA',
      border: 'rgba(224, 149, 168, 0.55)',
      matBorder: 'rgba(245, 197, 210, 0.90)',
      ink: '#3A1E28',
      accent: '#B43354',
      muted: '#8C5A68',
      sparkle: '#FFF5D8',
    },
  } as const;
  const pal = themes[atmosphere];

  const bgGrad = ctx.createLinearGradient(0, 0, 0, H);
  bgGrad.addColorStop(0, pal.bgTop);
  bgGrad.addColorStop(1, pal.bgBot);
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, W, H);
  drawSnowSparkles(ctx, W, H, pal.sparkle, 36);

  // Card Outer Drop Shadow
  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.52)';
  ctx.shadowBlur = 46;
  ctx.shadowOffsetY = 20;
  ctx.fillStyle = pal.paper;
  drawRoundedRectPath(ctx, 84, 74, 912, 1412, 28);
  ctx.fill();
  ctx.restore();

  // Upper Page (Plan A: Framed 3D Snow Window + Caption + NOEL 12.25 Postmark)
  ctx.fillStyle = pal.paper;
  drawRoundedRectPath(ctx, 84, 74, 912, 556, 28);
  ctx.fill();
  drawCottonPaperGrain(ctx, 84, 74, 912, 556);
  ctx.strokeStyle = pal.border;
  ctx.lineWidth = 2.5;
  ctx.stroke();

  await drawComposedArtwork(ctx, {
    artworkUrl,
    filterId: state.filterId,
    stickers: state.stickers,
    x: 120,
    y: 108,
    w: 840,
    h: 406,
    radius: 22,
  });

  // Recessed cut-paper inner mat frame border
  ctx.save();
  ctx.strokeStyle = pal.matBorder;
  ctx.lineWidth = 4;
  drawRoundedRectPath(ctx, 134, 122, 812, 378, 16);
  ctx.stroke();
  ctx.restore();

  ctx.fillStyle = pal.accent;
  ctx.font = `600 28px ${SERIF_FONT}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(pack.upperTitle, 126, 560);

  ctx.fillStyle = pal.muted;
  ctx.font = `italic 500 21px ${DISPLAY_FONT}`;
  ctx.fillText(pack.upperSubtitle, 126, 596);

  drawNoelPostmark(ctx, 906, 574, 42, pal.accent, pack.postmarkTop, pack.postmarkBottom);

  // Lower Page (Plan A: Pure Warm Cotton Paper Blessing + Revealed Voucher)
  ctx.fillStyle = pal.paper;
  drawRoundedRectPath(ctx, 84, 632, 912, 854, 28);
  ctx.fill();
  drawCottonPaperGrain(ctx, 84, 632, 912, 854);
  ctx.strokeStyle = pal.border;
  ctx.lineWidth = 2.5;
  ctx.stroke();

  // Horizontal Center-Crease Gutter Shadow
  const creaseGrad = ctx.createLinearGradient(0, 616, 0, 658);
  creaseGrad.addColorStop(0, 'rgba(0, 0, 0, 0)');
  creaseGrad.addColorStop(0.45, 'rgba(0, 0, 0, 0.18)');
  creaseGrad.addColorStop(0.55, 'rgba(0, 0, 0, 0.14)');
  creaseGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = creaseGrad;
  ctx.fillRect(86, 616, 908, 42);

  // Salutation & Date Badge
  ctx.fillStyle = pal.accent;
  ctx.font = `italic 700 40px ${DISPLAY_FONT}`;
  ctx.textAlign = 'left';
  ctx.fillText(`Dear ${toName.trim() || 'Friend'},`, 136, 706);

  ctx.strokeStyle = pal.border;
  ctx.lineWidth = 2;
  drawRoundedRectPath(ctx, 768, 672, 176, 44, 22);
  ctx.stroke();
  ctx.fillStyle = pal.muted;
  ctx.font = `500 21px ${SANS_FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(pack.dateBadge, 856, 694);

  // Hairline Rule
  ctx.beginPath();
  ctx.moveTo(136, 742);
  ctx.lineTo(944, 742);
  ctx.strokeStyle = pal.border;
  ctx.lineWidth = 2;
  ctx.stroke();

  // Blessing Body
  ctx.fillStyle = pal.ink;
  ctx.font = `500 34px ${SERIF_FONT}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  drawWrappedText(ctx, text, 136, 804, 808, 56, 5);

  // Signature
  ctx.fillStyle = pal.accent;
  ctx.font = `italic 600 32px ${DISPLAY_FONT}`;
  ctx.textAlign = 'right';
  ctx.fillText(`— ${fromName.trim() || 'MerryBox'}`, 944, state.voucher.enabled ? 1126 : 1408);

  // Full-Width Revealed Gold-Foil Voucher Ticket
  if (state.voucher.enabled) {
    ctx.save();
    ctx.fillStyle = '#FFFBF2';
    drawRoundedRectPath(ctx, 136, 1168, 808, 270, 26);
    ctx.fill();
    ctx.setLineDash([10, 8]);
    ctx.strokeStyle = 'rgba(168, 36, 44, 0.52)';
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.restore();

    ctx.fillStyle = '#A8242C';
    ctx.font = `700 26px ${SERIF_FONT}`;
    ctx.textAlign = 'left';
    ctx.fillText(`🎁 ${state.voucher.title.trim() || `${pack.shortName}心意兑换券`}`, 170, 1218);

    ctx.fillStyle = '#1D5E44';
    ctx.font = `600 22px ${SANS_FONT}`;
    ctx.textAlign = 'right';
    ctx.fillText(`✦ ${pack.shortName}心意兑现券`, 910, 1218);

    ctx.fillStyle = '#FAF2E1';
    drawRoundedRectPath(ctx, 168, 1248, 744, 158, 18);
    ctx.fill();
    ctx.strokeStyle = 'rgba(212, 175, 106, 0.65)';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = '#5C1318';
    ctx.font = `700 30px ${SERIF_FONT}`;
    drawCenteredWrappedLines(
      ctx,
      state.voucher.detail.trim() || '凭本券随时兑换一次冬日惊喜陪伴',
      540,
      1327,
      680,
      44,
      2
    );
  }

  return {
    title: `${pack.name}专属贺卡`,
    subtitle: '上下折卡高清留念图，含专属画窗与金箔彩蛋券',
    dimensions: '1080 × 1560 px',
    filename: `merrybox-card-${state.occasionId}-${Date.now()}.png`,
    dataUrl: canvas.toDataURL('image/png'),
  };
}

/**
 * 2. WeChat Red Packet Cover Official Spec (957 × 1278)
 */
export async function exportRedPacketCover(state: StudioState): Promise<ExportResult> {
  const W = 957;
  const H = 1278;
  const { canvas, ctx } = createCanvas(W, H);
  const artworkUrl = resolveArtworkUrl(state);
  const pack = getOccasionPack(state.occasionId);

  await drawComposedArtwork(ctx, {
    artworkUrl,
    filterId: state.filterId,
    stickers: state.stickers,
    x: 0,
    y: 0,
    w: W,
    h: H,
  });

  const bottomGrad = ctx.createLinearGradient(0, H * 0.62, 0, H);
  bottomGrad.addColorStop(0, 'rgba(15, 24, 20, 0)');
  bottomGrad.addColorStop(1, 'rgba(15, 24, 20, 0.72)');
  ctx.fillStyle = bottomGrad;
  ctx.fillRect(0, H * 0.62, W, H * 0.38);

  if (state.redPacketBadge === 'gold-frame') {
    ctx.strokeStyle = 'rgba(232, 201, 138, 0.85)';
    ctx.lineWidth = 6;
    drawRoundedRectPath(ctx, 32, 32, W - 64, H - 64, 34);
    ctx.stroke();
    ctx.lineWidth = 2;
    drawRoundedRectPath(ctx, 48, 48, W - 96, H - 96, 26);
    ctx.stroke();
  } else if (state.redPacketBadge === 'merry') {
    ctx.fillStyle = 'rgba(168, 36, 44, 0.9)';
    drawRoundedRectPath(ctx, W / 2 - 205, 58, 410, 68, 34);
    ctx.fill();
    ctx.strokeStyle = '#E8C98A';
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.fillStyle = '#FAF5EC';
    ctx.font = `700 30px ${SERIF_FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('MERRY CHRISTMAS', W / 2, 92);
  } else if (state.redPacketBadge === 'holly') {
    ctx.fillStyle = 'rgba(15, 41, 32, 0.78)';
    drawRoundedRectPath(ctx, W / 2 - 170, 56, 340, 60, 30);
    ctx.fill();
    ctx.strokeStyle = '#D4AF6A';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#F5DFB0';
    ctx.font = `600 28px ${SERIF_FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('✦ 圣诞限定封面 ✦', W / 2, 86);
  }

  return {
    title: `${pack.shortName}节日海报`,
    subtitle: '高清竖版海报，适合发朋友圈配图或珍藏',
    dimensions: '957 × 1278 px',
    filename: `merrybox-poster-${state.occasionId}-${Date.now()}.png`,
    dataUrl: canvas.toDataURL('image/png'),
  };
}

/**
 * 3. Occasion Avatar HD Exporter (1080 × 1080)
 */
export async function exportAvatar(state: StudioState): Promise<ExportResult> {
  const S = 1080;
  const { canvas, ctx } = createCanvas(S, S);
  const artworkUrl = resolveArtworkUrl(state);
  const pack = getOccasionPack(state.occasionId);

  await drawComposedArtwork(ctx, {
    artworkUrl,
    filterId: state.filterId,
    stickers: state.stickers,
    x: 0,
    y: 0,
    w: S,
    h: S,
  });

  if (state.avatarFrame === 'holly-wreath') {
    const outerRing =
      state.occasionId === 'newyear'
        ? '#A61C1B'
        : state.occasionId === 'birthday'
          ? '#E0708C'
          : '#1D5E44';
    const dotA =
      state.occasionId === 'newyear'
        ? '#F6D37C'
        : state.occasionId === 'birthday'
          ? '#FFF2D6'
          : '#C72C34';
    const dotB =
      state.occasionId === 'newyear'
        ? '#FFF1C2'
        : state.occasionId === 'birthday'
          ? '#F7C978'
          : '#E8C98A';
    ctx.strokeStyle = outerRing;
    ctx.lineWidth = 44;
    ctx.beginPath();
    ctx.arc(S / 2, S / 2, S / 2 - 22, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = '#E8C98A';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(S / 2, S / 2, S / 2 - 44, 0, Math.PI * 2);
    ctx.stroke();

    const spots = 12;
    for (let i = 0; i < spots; i += 1) {
      const ang = (i / spots) * Math.PI * 2;
      const bx = S / 2 + Math.cos(ang) * (S / 2 - 22);
      const by = S / 2 + Math.sin(ang) * (S / 2 - 22);
      ctx.fillStyle = i % 2 === 0 ? dotA : dotB;
      ctx.beginPath();
      ctx.arc(bx, by, 14, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (state.avatarFrame === 'gold-snow') {
    ctx.strokeStyle = '#E8C98A';
    ctx.lineWidth = 24;
    ctx.beginPath();
    ctx.arc(S / 2, S / 2, S / 2 - 14, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = '#A8242C';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(S / 2, S / 2, S / 2 - 32, 0, Math.PI * 2);
    ctx.stroke();
    drawSnowSparkles(ctx, S, S, '#FAF5EC', 28);
  } else if (state.avatarFrame === 'santa-corner') {
    ctx.fillStyle = '#A8242C';
    ctx.beginPath();
    ctx.moveTo(S - 290, 0);
    ctx.lineTo(S, 0);
    ctx.lineTo(S, 290);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#FAF5EC';
    ctx.font = `700 42px ${SERIF_FONT}`;
    ctx.save();
    ctx.translate(S - 110, 110);
    ctx.rotate(Math.PI / 4);
    ctx.textAlign = 'center';
    ctx.fillText('2026 圣诞', 0, 12);
    ctx.restore();
  } else if (state.avatarFrame === 'knit-warm') {
    ctx.strokeStyle = '#A8242C';
    ctx.lineWidth = 34;
    drawRoundedRectPath(ctx, 17, 17, S - 34, S - 34, 150);
    ctx.stroke();

    ctx.setLineDash([22, 16]);
    ctx.strokeStyle = '#FAF5EC';
    ctx.lineWidth = 7;
    drawRoundedRectPath(ctx, 36, 36, S - 72, S - 72, 130);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  return {
    title: `${pack.shortName}专属头像`,
    subtitle: `适配微信与小红书头像，一键换上${pack.shortName}氛围`,
    dimensions: '1080 × 1080 px',
    filename: `merrybox-avatar-${state.occasionId}-${Date.now()}.png`,
    dataUrl: canvas.toDataURL('image/png'),
  };
}

/**
 * 4. Phone Lockscreen Wallpaper HD Exporter (1170 × 2532)
 */
export async function exportWallpaper(state: StudioState): Promise<ExportResult> {
  const W = 1170;
  const H = 2532;
  const { canvas, ctx } = createCanvas(W, H);
  const artworkUrl = resolveArtworkUrl(state);
  const pack = getOccasionPack(state.occasionId);
  const atmosphere = resolveAtmosphere(state.artworkSource, state.presetId, state.occasionId);

  const pal =
    atmosphere === 'aurora'
      ? {
          top: '#0A172B',
          mid: '#122D4A',
          bot: '#081220',
          title: '#DDF0FF',
          sub: 'rgba(232, 244, 255, 0.86)',
          sparkle: '#E8F4FF',
        }
      : atmosphere === 'cafe'
        ? {
            top: '#FBF3E4',
            mid: '#F4E3C9',
            bot: '#EAD2B0',
            title: '#8C422E',
            sub: 'rgba(59, 38, 24, 0.85)',
            sparkle: '#C89B45',
          }
        : atmosphere === 'newyear'
          ? {
              top: '#5E0E14',
              mid: '#3F070C',
              bot: '#1D0306',
              title: '#FBE0A4',
              sub: 'rgba(255, 243, 224, 0.88)',
              sparkle: '#FFE499',
            }
          : atmosphere === 'birthday'
            ? {
                top: '#FFF5F3',
                mid: '#FCE2E7',
                bot: '#F3C8D3',
                title: '#B43354',
                sub: 'rgba(72, 34, 48, 0.86)',
                sparkle: '#E8B86A',
              }
            : atmosphere === 'velvet'
              ? {
                  top: '#221015',
                  mid: '#31161E',
                  bot: '#14090C',
                  title: '#F5DFB0',
                  sub: 'rgba(250, 245, 236, 0.86)',
                  sparkle: '#FFE0A3',
                }
              : {
                  top: '#0C2119',
                  mid: '#133126',
                  bot: '#091A13',
                  title: '#F5DFB0',
                  sub: 'rgba(250, 245, 236, 0.86)',
                  sparkle: '#FAF5EC',
                };

  const bgGrad = ctx.createLinearGradient(0, 0, 0, H);
  bgGrad.addColorStop(0, pal.top);
  bgGrad.addColorStop(0.5, pal.mid);
  bgGrad.addColorStop(1, pal.bot);
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, W, H);
  drawSnowSparkles(ctx, W, H, pal.sparkle, 48);

  const isLightWallpaper = atmosphere === 'cafe' || atmosphere === 'birthday';
  ctx.save();
  ctx.shadowColor = isLightWallpaper ? 'rgba(86, 54, 24, 0.22)' : 'rgba(0,0,0,0.5)';
  ctx.shadowBlur = 50;
  ctx.fillStyle = '#FAF5EC';
  drawRoundedRectPath(ctx, 74, 590, W - 148, 1340, 44);
  ctx.fill();
  ctx.restore();

  await drawComposedArtwork(ctx, {
    artworkUrl,
    filterId: state.filterId,
    stickers: state.stickers,
    x: 96,
    y: 612,
    w: W - 192,
    h: 1296,
    radius: 32,
  });

  ctx.fillStyle = pal.title;
  ctx.font = `600 32px ${SERIF_FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText(`✦  ${pack.coverStamp}  ✦`, W / 2, 198);

  if (state.showWallpaperCountdown) {
    ctx.fillStyle = pal.title;
    ctx.font = `700 40px ${SERIF_FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText(pack.upperTitle, W / 2, 2096);

    const rawText = state.blessing.text.trim();
    const cleanTo = state.blessing.toName.trim();
    const captionLine =
      rawText.length <= 42
        ? rawText
        : cleanTo
          ? `For ${cleanTo} · ${pack.upperSubtitle}`
          : pack.upperSubtitle;
    ctx.fillStyle = pal.sub;
    ctx.font = `400 32px ${SERIF_FONT}`;
    drawCenteredWrappedLines(ctx, captionLine, W / 2, 2184, 920, 48, 2);
  }

  return {
    title: `${pack.shortName}专属锁屏壁纸`,
    subtitle: '顶部已为手机锁屏时钟预留留白区，设为锁屏直接对齐',
    dimensions: '1170 × 2532 px',
    filename: `merrybox-wallpaper-${state.occasionId}-${Date.now()}.png`,
    dataUrl: canvas.toDataURL('image/png'),
  };
}

/**
 * 5. Physical Merch Mockup Suite Poster Exporter (1080 × 1350)
 * Composites user artwork onto real studio photographs using multiply blend + gloss overlays.
 */
export async function exportMerchShowcase(state: StudioState): Promise<ExportResult> {
  const W = 1080;
  const H = 1350;
  const { canvas, ctx } = createCanvas(W, H);
  const artworkUrl = resolveArtworkUrl(state);

  const bgGrad = ctx.createLinearGradient(0, 0, 0, H);
  bgGrad.addColorStop(0, '#0F2920');
  bgGrad.addColorStop(1, '#193F32');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, W, H);
  drawSnowSparkles(ctx, W, H, '#E8C98A', 30);

  ctx.fillStyle = '#E8C98A';
  ctx.font = `700 44px ${SERIF_FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText('我的圣诞限定周边套装', W / 2, 102);

  ctx.fillStyle = 'rgba(250, 245, 236, 0.78)';
  ctx.font = `400 24px ${SANS_FONT}`;
  ctx.fillText('MerryBox 圣诞周边工坊 · 实拍级实体文创套装', W / 2, 152);

  const cardW = 456;
  const cardH = 500;
  const positions = [
    { x: 66, y: 205 },
    { x: 558, y: 205 },
    { x: 66, y: 735 },
    { x: 558, y: 735 },
  ];

  for (let i = 0; i < MOCKUP_SPECS.length; i += 1) {
    const spec = MOCKUP_SPECS[i];
    const pos = positions[i];

    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.32)';
    ctx.shadowBlur = 24;
    ctx.fillStyle = '#FAF5EC';
    drawRoundedRectPath(ctx, pos.x, pos.y, cardW, cardH, 24);
    ctx.fill();
    ctx.restore();
    drawCottonPaperGrain(ctx, pos.x, pos.y, cardW, cardH);

    const photoX = pos.x + 18;
    const photoY = pos.y + 18;
    const photoSize = cardW - 36; // 420x420 studio square

    const mockupImg = await loadImage(spec.bgUrl);
    ctx.save();
    drawRoundedRectPath(ctx, photoX, photoY, photoSize, 382, 16);
    ctx.clip();
    drawImageCover(ctx, mockupImg, photoX, photoY, photoSize, 382);

    const slotX = photoX + (spec.slot.leftPct / 100) * photoSize;
    const slotY = photoY + (spec.slot.topPct / 100) * 382;
    const slotW = (spec.slot.widthPct / 100) * photoSize;
    const slotH = (spec.slot.heightPct / 100) * 382;

    ctx.save();
    if (spec.blendMultiply) {
      ctx.globalCompositeOperation = 'multiply';
      ctx.globalAlpha = 0.92;
    } else {
      ctx.globalAlpha = 0.94;
    }
    await drawComposedArtwork(ctx, {
      artworkUrl,
      filterId: state.filterId,
      stickers: state.stickers,
      x: slotX,
      y: slotY,
      w: slotW,
      h: slotH,
      radius: spec.slot.radiusPx,
    });
    ctx.restore();

    if (spec.glossOverlay) {
      const gloss = ctx.createLinearGradient(slotX, 0, slotX + slotW, 0);
      gloss.addColorStop(0, 'rgba(0,0,0,0.08)');
      gloss.addColorStop(0.35, 'rgba(255,255,255,0.22)');
      gloss.addColorStop(1, 'rgba(0,0,0,0.06)');
      ctx.fillStyle = gloss;
      drawRoundedRectPath(ctx, slotX, slotY, slotW, slotH, spec.slot.radiusPx);
      ctx.fill();
    }
    ctx.restore();

    ctx.fillStyle = '#1E2421';
    ctx.font = `700 26px ${SERIF_FONT}`;
    ctx.textAlign = 'left';
    ctx.fillText(spec.title, pos.x + 26, pos.y + 444);

    ctx.fillStyle = '#A8242C';
    ctx.font = `600 18px ${SANS_FONT}`;
    ctx.fillText(spec.tag, pos.x + 26, pos.y + 474);
  }

  ctx.fillStyle = 'rgba(250, 245, 236, 0.72)';
  ctx.font = `500 22px ${SERIF_FONT}`;
  ctx.textAlign = 'center';
  const sign = state.blessing.fromName.trim()
    ? `Designed by ${state.blessing.fromName.trim()} · MerryBox 2026`
    : 'Designed with MerryBox 圣诞礼信工坊';
  ctx.fillText(sign, W / 2, 1294);

  return {
    title: '圣诞周边套装海报',
    subtitle: '实拍棚拍质感四宫格海报，适合发朋友圈/小红书晒图',
    dimensions: '1080 × 1350 px',
    filename: `merrybox-merch-suite-${Date.now()}.png`,
    dataUrl: canvas.toDataURL('image/png'),
  };
}

/**
 * 5. Physical Scannable QR Gift-Invitation Poster (1080 × 1440)
 */
export async function exportSharePoster(
  state: StudioState,
  shareUrl: string
): Promise<ExportResult> {
  const W = 1080;
  const H = 1440;
  const { canvas, ctx } = createCanvas(W, H);
  const artworkUrl = resolveArtworkUrl(state);
  const pack = getOccasionPack(state.occasionId);
  const atmosphere = resolveAtmosphere(state.artworkSource, state.presetId, state.occasionId);
  const { toName, fromName } = state.blessing;

  const palettes = {
    aurora: {
      bgTop: '#0A1526',
      bgBottom: '#142A45',
      ink: '#162C47',
      subInk: '#4A617D',
      accent: '#275996',
      qrDark: '#122742',
      gold: '#B59457',
      pillBg: 'rgba(39, 89, 150, 0.10)',
    },
    cafe: {
      bgTop: '#F5E7D2',
      bgBottom: '#E7D1B2',
      ink: '#462413',
      subInk: '#785038',
      accent: '#A45328',
      qrDark: '#462413',
      gold: '#B6843E',
      pillBg: 'rgba(164, 83, 40, 0.10)',
    },
    market: {
      bgTop: '#0D211A',
      bgBottom: '#18362B',
      ink: '#1A2E24',
      subInk: '#5B5349',
      accent: '#A8242C',
      qrDark: '#123125',
      gold: '#C6A054',
      pillBg: 'rgba(168, 36, 44, 0.08)',
    },
    velvet: {
      bgTop: '#260E14',
      bgBottom: '#13060A',
      ink: '#3B1117',
      subInk: '#78484E',
      accent: '#9E222E',
      qrDark: '#4B111A',
      gold: '#D1A95A',
      pillBg: 'rgba(158, 34, 46, 0.09)',
    },
    newyear: {
      bgTop: '#631015',
      bgBottom: '#2B0408',
      ink: '#3A0E10',
      subInk: '#7A4634',
      accent: '#A81C1B',
      qrDark: '#4A0C0E',
      gold: '#D8A24A',
      pillBg: 'rgba(168, 28, 27, 0.09)',
    },
    birthday: {
      bgTop: '#FCE3E8',
      bgBottom: '#F1C7D2',
      ink: '#472130',
      subInk: '#8A5666',
      accent: '#B63456',
      qrDark: '#5A1F34',
      gold: '#D99E68',
      pillBg: 'rgba(182, 52, 86, 0.09)',
    },
  } as const;
  const pal = palettes[atmosphere];
  const isLightPoster = atmosphere === 'cafe' || atmosphere === 'birthday';

  const bgGrad = ctx.createLinearGradient(0, 0, 0, H);
  bgGrad.addColorStop(0, pal.bgTop);
  bgGrad.addColorStop(1, pal.bgBottom);
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, W, H);
  drawSnowSparkles(ctx, W, H, isLightPoster ? '#C69156' : '#FFECC4', 38);

  // Elevated warm ivory cotton stationery ticket
  ctx.save();
  ctx.shadowColor = isLightPoster ? 'rgba(66, 38, 16, 0.22)' : 'rgba(0, 0, 0, 0.55)';
  ctx.shadowBlur = 46;
  ctx.shadowOffsetY = 20;
  ctx.fillStyle = '#FAF4E8';
  drawRoundedRectPath(ctx, 92, 92, 896, 1256, 32);
  ctx.fill();
  ctx.restore();
  drawCottonPaperGrain(ctx, 92, 92, 896, 1256);

  ctx.strokeStyle = pal.gold;
  ctx.lineWidth = 2.5;
  drawRoundedRectPath(ctx, 114, 114, 852, 1212, 24);
  ctx.stroke();

  // Top Snow-Globe circular diorama window
  const cx = 540;
  const cy = 412;
  const r = 258;

  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r + 14, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(202, 162, 88, 0.45)';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.clip();
  await drawComposedArtwork(ctx, {
    artworkUrl,
    filterId: state.filterId,
    stickers: state.stickers,
    x: cx - r,
    y: cy - r,
    w: r * 2,
    h: r * 2,
  });

  // Subtle dome glass crescent highlight
  const domeGlare = ctx.createRadialGradient(cx - 90, cy - 110, 20, cx - 50, cy - 60, r);
  domeGlare.addColorStop(0, 'rgba(255, 255, 255, 0.26)');
  domeGlare.addColorStop(0.55, 'rgba(255, 255, 255, 0.04)');
  domeGlare.addColorStop(1, 'rgba(0, 0, 0, 0.16)');
  ctx.fillStyle = domeGlare;
  ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
  ctx.restore();

  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.strokeStyle = pal.gold;
  ctx.lineWidth = 4;
  ctx.stroke();

  // Editorial header badge & title
  ctx.fillStyle = pal.accent;
  ctx.font = `700 22px ${DISPLAY_FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(pack.coverStamp, cx, 720);

  const cleanTo = toName.trim();
  const cleanFrom = fromName.trim();
  ctx.fillStyle = pal.ink;
  ctx.font = `700 46px ${SERIF_FONT}`;
  ctx.fillText(cleanTo ? `写给 ${cleanTo} 的${pack.name}` : `一份专属${pack.name}`, cx, 792);

  ctx.fillStyle = pal.subInk;
  ctx.font = `500 25px ${SERIF_FONT}`;
  ctx.fillText(
    cleanFrom ? `From ${cleanFrom} · 已为你封好立体贺卡与专属心意` : '已为你封好立体贺卡与专属心意',
    cx,
    856
  );

  if (state.voucher.enabled) {
    ctx.fillStyle = pal.pillBg;
    drawRoundedRectPath(ctx, 252, 898, 576, 54, 27);
    ctx.fill();
    ctx.strokeStyle = pal.gold;
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.fillStyle = pal.accent;
    ctx.font = `600 22px ${SERIF_FONT}`;
    ctx.fillText('✦ 内含金箔彩蛋券惊喜 · 扫码亲手揭晓 ✦', cx, 926);
  }

  // Perforated dashed ticket divider + left/right semicircle notches
  const divY = 1014;
  ctx.save();
  ctx.setLineDash([10, 10]);
  ctx.strokeStyle = 'rgba(181, 148, 87, 0.55)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(136, divY);
  ctx.lineTo(944, divY);
  ctx.stroke();
  ctx.restore();

  const notchGrad = ctx.createLinearGradient(0, divY - 24, 0, divY + 24);
  notchGrad.addColorStop(0, pal.bgTop);
  notchGrad.addColorStop(1, pal.bgBottom);
  ctx.fillStyle = notchGrad;
  ctx.beginPath();
  ctx.arc(92, divY, 22, -Math.PI / 2, Math.PI / 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(988, divY, 22, Math.PI / 2, (Math.PI * 3) / 2);
  ctx.fill();

  // Scannable QR Code ticket footer
  const qrCanvas = document.createElement('canvas');
  await QRCode.toCanvas(qrCanvas, shareUrl, {
    width: 220,
    margin: 2,
    errorCorrectionLevel: 'M',
    color: {
      dark: pal.qrDark,
      light: '#FFFDF8',
    },
  });

  ctx.save();
  ctx.shadowColor = 'rgba(20, 14, 10, 0.12)';
  ctx.shadowBlur = 18;
  ctx.shadowOffsetY = 6;
  ctx.fillStyle = '#FFFDF8';
  drawRoundedRectPath(ctx, 166, 1054, 240, 240, 20);
  ctx.fill();
  ctx.restore();
  ctx.strokeStyle = pal.gold;
  ctx.lineWidth = 2;
  drawRoundedRectPath(ctx, 166, 1054, 240, 240, 20);
  ctx.stroke();
  ctx.drawImage(qrCanvas, 178, 1066, 216, 216);

  // Right-side QR callout typography
  const textX = 446;
  ctx.textAlign = 'left';
  ctx.fillStyle = pal.pillBg;
  drawRoundedRectPath(ctx, textX, 1076, 198, 36, 18);
  ctx.fill();
  ctx.fillStyle = pal.accent;
  ctx.font = `700 16px ${DISPLAY_FONT}`;
  ctx.fillText('SCAN TO UNBOX', textX + 24, 1095);

  ctx.fillStyle = pal.ink;
  ctx.font = `700 34px ${SERIF_FONT}`;
  ctx.fillText('微信扫一扫 · 长按识别拆封', textX, 1152);

  ctx.fillStyle = pal.subInk;
  ctx.font = `500 23px ${SANS_FONT}`;
  ctx.fillText(`${pack.unboxWipeHint}，展开专属${pack.name}`, textX, 1202);

  const shortDisplay = shareUrl.replace(/^https?:\/\//, '');
  const isPrivateOrLocal =
    /^(localhost|127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|\d{1,3}(\.\d{1,3}){3}|[^/]+\.local)(:|\/|$)/i.test(
      shortDisplay
    );
  const footerLabel = isPrivateOrLocal
    ? `MerryBox · ${pack.coverKeepsake}`
    : shortDisplay.length > 36
      ? `${shortDisplay.slice(0, 35)}…`
      : shortDisplay;
  ctx.fillStyle = 'rgba(105, 90, 74, 0.72)';
  ctx.font = `500 18px ${SANS_FONT}`;
  ctx.fillText(footerLabel, textX, 1252);

  return {
    title: '扫码拆礼邀请海报',
    subtitle: '发给好友或晒朋友圈，扫码即可亲手拆信',
    dimensions: '1080 × 1440 px',
    filename: `merrybox-invite-poster-${Date.now()}.png`,
    dataUrl: canvas.toDataURL('image/png'),
  };
}
