import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { Clock, Sparkles, Wind } from 'lucide-react';
import { ATMOSPHERE_UI } from '../data/atmosphere';
import { getOccasionPack } from '../data/occasions';
import type { AtmosphereId, OccasionId } from '../types/studio';
import { primeMobileInteractiveMedia } from '../utils/mobileSensors';
import { playScratchSparkleSound, playUnboxRevealSound } from '../utils/musicBox';

interface FrostyWindowUnboxProps {
  atmosphere: AtmosphereId;
  occasionId?: OccasionId;
  toName: string;
  fromName: string;
  isLocked?: boolean;
  lockLabel?: string;
  remainingText?: string;
  isPreviewMode?: boolean;
  onBypassLock?: () => void;
  onStartMusic?: () => void;
  onRevealed: () => void;
}

const FROST_PALETTE: Record<
  AtmosphereId,
  {
    baseTop: string;
    baseMid: string;
    baseBot: string;
    rimFrost: string;
    bokehWarm: string;
    bokehAccent: string;
    dropletTint: string;
  }
> = {
  aurora: {
    baseTop: 'rgba(202, 224, 246, 0.88)',
    baseMid: 'rgba(180, 208, 236, 0.84)',
    baseBot: 'rgba(156, 188, 224, 0.88)',
    rimFrost: 'rgba(232, 244, 255, 0.56)',
    bokehWarm: 'rgba(255, 224, 158, 0.28)',
    bokehAccent: 'rgba(152, 214, 255, 0.25)',
    dropletTint: 'rgba(236, 247, 255, 0.65)',
  },
  cafe: {
    baseTop: 'rgba(244, 226, 202, 0.88)',
    baseMid: 'rgba(234, 211, 182, 0.85)',
    baseBot: 'rgba(218, 191, 158, 0.88)',
    rimFrost: 'rgba(255, 247, 232, 0.54)',
    bokehWarm: 'rgba(255, 206, 132, 0.34)',
    bokehAccent: 'rgba(255, 236, 198, 0.26)',
    dropletTint: 'rgba(255, 248, 234, 0.65)',
  },
  market: {
    baseTop: 'rgba(220, 232, 220, 0.88)',
    baseMid: 'rgba(202, 218, 204, 0.85)',
    baseBot: 'rgba(182, 200, 186, 0.88)',
    rimFrost: 'rgba(246, 252, 244, 0.52)',
    bokehWarm: 'rgba(255, 214, 140, 0.30)',
    bokehAccent: 'rgba(196, 236, 208, 0.24)',
    dropletTint: 'rgba(245, 252, 246, 0.65)',
  },
  velvet: {
    baseTop: 'rgba(238, 216, 214, 0.88)',
    baseMid: 'rgba(226, 198, 196, 0.85)',
    baseBot: 'rgba(206, 174, 174, 0.88)',
    rimFrost: 'rgba(255, 242, 240, 0.54)',
    bokehWarm: 'rgba(255, 208, 146, 0.32)',
    bokehAccent: 'rgba(255, 212, 218, 0.24)',
    dropletTint: 'rgba(255, 244, 242, 0.65)',
  },
  newyear: {
    baseTop: 'rgba(246, 216, 186, 0.90)',
    baseMid: 'rgba(236, 192, 162, 0.87)',
    baseBot: 'rgba(218, 158, 134, 0.90)',
    rimFrost: 'rgba(255, 234, 190, 0.58)',
    bokehWarm: 'rgba(255, 208, 96, 0.42)',
    bokehAccent: 'rgba(235, 92, 82, 0.26)',
    dropletTint: 'rgba(255, 232, 168, 0.72)',
  },
  birthday: {
    baseTop: 'rgba(254, 232, 238, 0.90)',
    baseMid: 'rgba(248, 216, 224, 0.87)',
    baseBot: 'rgba(236, 194, 208, 0.90)',
    rimFrost: 'rgba(255, 248, 246, 0.62)',
    bokehWarm: 'rgba(255, 226, 162, 0.38)',
    bokehAccent: 'rgba(246, 164, 190, 0.30)',
    dropletTint: 'rgba(255, 244, 236, 0.76)',
  },
};

const WATER_BEADS = [
  { x: 0.14, y: 0.19, r: 4.2 },
  { x: 0.83, y: 0.16, r: 3.6 },
  { x: 0.22, y: 0.34, r: 5.0 },
  { x: 0.77, y: 0.29, r: 4.4 },
  { x: 0.11, y: 0.56, r: 3.8 },
  { x: 0.88, y: 0.48, r: 5.2 },
  { x: 0.31, y: 0.74, r: 4.6 },
  { x: 0.69, y: 0.71, r: 3.9 },
  { x: 0.18, y: 0.84, r: 4.8 },
  { x: 0.84, y: 0.81, r: 4.1 },
  { x: 0.46, y: 0.15, r: 3.4 },
  { x: 0.58, y: 0.86, r: 4.3 },
  { x: 0.08, y: 0.38, r: 3.5 },
  { x: 0.91, y: 0.64, r: 3.7 },
];

export const FrostyWindowUnbox: React.FC<FrostyWindowUnboxProps> = ({
  atmosphere,
  occasionId = 'christmas',
  toName,
  fromName,
  isLocked = false,
  lockLabel,
  remainingText,
  isPreviewMode = false,
  onBypassLock,
  onStartMusic,
  onRevealed,
}) => {
  const ui = ATMOSPHERE_UI[atmosphere];
  const frost = FROST_PALETTE[atmosphere];
  const pack = getOccasionPack(occasionId);

  const cleanTo = toName.trim() || '特别的你';
  const cleanFrom = fromName.trim();

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sparkCanvasRef = useRef<HTMLCanvasElement>(null);
  const wipeSparksRef = useRef<
    Array<{ x: number; y: number; vx: number; vy: number; r: number; life: number; maxLife: number; color: string }>
  >([]);
  const sparkRafRef = useRef<number | null>(null);
  const wipingRef = useRef(false);
  const lastPtRef = useRef<{ x: number; y: number } | null>(null);
  const wipeGridRef = useRef<Uint8Array>(new Uint8Array(400));
  const wipedCountRef = useRef(0);
  const lastSoundAtRef = useRef(0);
  const musicStartedRef = useRef(false);
  const revealedRef = useRef(false);
  const sizeRef = useRef<{ w: number; h: number }>({ w: 390, h: 844 });

  const [startedWiping, setStartedWiping] = useState(false);
  const [dissolving, setDissolving] = useState(false);

  const onRevealedRef = useRef(onRevealed);
  onRevealedRef.current = onRevealed;

  const paintWinterFrost = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const w = Math.max(300, Math.round(rect.width || window.innerWidth));
    const h = Math.max(500, Math.round(rect.height || window.innerHeight));
    sizeRef.current = { w, h };
    wipeGridRef.current.fill(0);
    wipedCountRef.current = 0;

    canvas.width = w;
    canvas.height = h;
    if (sparkCanvasRef.current) {
      sparkCanvasRef.current.width = w;
      sparkCanvasRef.current.height = h;
    }
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.globalCompositeOperation = 'source-over';
    ctx.clearRect(0, 0, w, h);

    // 1. Translucent winter window condensation gradient
    const bgGrad = ctx.createLinearGradient(0, 0, 0, h);
    bgGrad.addColorStop(0, frost.baseTop);
    bgGrad.addColorStop(0.5, frost.baseMid);
    bgGrad.addColorStop(1, frost.baseBot);
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, w, h);

    // 2. Soft warm golden bokeh & candle glow bleeding gently from behind the glass
    const bokehSpots = [
      { cx: w * 0.5, cy: h * 0.42, r: w * 0.46, color: frost.bokehWarm },
      { cx: w * 0.24, cy: h * 0.28, r: w * 0.34, color: frost.bokehAccent },
      { cx: w * 0.78, cy: h * 0.64, r: w * 0.38, color: frost.bokehWarm },
    ];
    bokehSpots.forEach((b) => {
      const rg = ctx.createRadialGradient(b.cx, b.cy, 4, b.cx, b.cy, b.r);
      rg.addColorStop(0, b.color);
      rg.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = rg;
      ctx.fillRect(0, 0, w, h);
    });

    // 3. Delicate icy frost-rim vignette framing the window edges
    const rimGrad = ctx.createRadialGradient(
      w * 0.5,
      h * 0.48,
      Math.min(w, h) * 0.24,
      w * 0.5,
      h * 0.48,
      Math.max(w, h) * 0.72,
    );
    rimGrad.addColorStop(0, 'rgba(255,255,255,0)');
    rimGrad.addColorStop(0.68, 'rgba(255,255,255,0.12)');
    rimGrad.addColorStop(1, frost.rimFrost);
    ctx.fillStyle = rimGrad;
    ctx.fillRect(0, 0, w, h);

    // 4. Subtle diagonal glass specular reflection
    const sheenGrad = ctx.createLinearGradient(0, 0, w * 0.85, h * 0.75);
    sheenGrad.addColorStop(0.18, 'rgba(255,255,255,0)');
    sheenGrad.addColorStop(0.32, 'rgba(255,255,255,0.16)');
    sheenGrad.addColorStop(0.42, 'rgba(255,255,255,0)');
    ctx.fillStyle = sheenGrad;
    ctx.fillRect(0, 0, w, h);

    // 5. Fine deterministic mist micro-droplets across the glass
    let seed = 1337;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    ctx.fillStyle = frost.dropletTint;
    for (let i = 0; i < 160; i++) {
      const dx = rand() * w;
      const dy = rand() * h;
      const dr = 0.7 + rand() * 1.4;
      ctx.beginPath();
      ctx.arc(dx, dy, dr, 0, Math.PI * 2);
      ctx.fill();
    }

    // 6. Occasion-matched glass surface details (icy beads for Christmas, warm bokeh sparks for New Year / Birthday)
    if (occasionId === 'christmas') {
      WATER_BEADS.forEach((bead) => {
        const bx = bead.x * w;
        const by = bead.y * h;
        ctx.beginPath();
        ctx.arc(bx + 0.8, by + 1.4, bead.r, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(15, 25, 42, 0.16)';
        ctx.fill();

        const beadGrad = ctx.createRadialGradient(
          bx - bead.r * 0.3,
          by - bead.r * 0.3,
          0.5,
          bx,
          by,
          bead.r,
        );
        beadGrad.addColorStop(0, 'rgba(255, 255, 255, 0.88)');
        beadGrad.addColorStop(0.55, 'rgba(240, 248, 255, 0.42)');
        beadGrad.addColorStop(1, 'rgba(210, 228, 248, 0.18)');
        ctx.beginPath();
        ctx.arc(bx, by, bead.r, 0, Math.PI * 2);
        ctx.fillStyle = beadGrad;
        ctx.fill();
      });
    } else {
      WATER_BEADS.forEach((bead, idx) => {
        const bx = bead.x * w;
        const by = bead.y * h;
        const glowR = bead.r * 3.4;
        const orbGrad = ctx.createRadialGradient(bx, by, 0.5, bx, by, glowR);
        if (occasionId === 'newyear') {
          orbGrad.addColorStop(0, idx % 2 === 0 ? 'rgba(255, 244, 198, 0.72)' : 'rgba(255, 196, 112, 0.58)');
          orbGrad.addColorStop(1, 'rgba(255, 196, 112, 0)');
        } else {
          orbGrad.addColorStop(0, idx % 2 === 0 ? 'rgba(255, 250, 232, 0.78)' : 'rgba(255, 206, 220, 0.56)');
          orbGrad.addColorStop(1, 'rgba(255, 206, 220, 0)');
        }
        ctx.fillStyle = orbGrad;
        ctx.beginPath();
        ctx.arc(bx, by, glowR, 0, Math.PI * 2);
        ctx.fill();
      });
    }
    // 7. Translucent Dreamy Peep-Glow Window (thin center-upper mist gently so warm card light bleeds through at frame 0)
    ctx.save();
    ctx.globalCompositeOperation = 'destination-out';
    const peekCx = w * 0.5;
    const peekCy = h * 0.44;
    const peekR = Math.min(w, 420) * 0.3;
    const peekGrad = ctx.createRadialGradient(peekCx, peekCy, peekR * 0.08, peekCx, peekCy, peekR);
    peekGrad.addColorStop(0, 'rgba(0, 0, 0, 0.58)');
    peekGrad.addColorStop(0.55, 'rgba(0, 0, 0, 0.24)');
    peekGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = peekGrad;
    ctx.beginPath();
    ctx.arc(peekCx, peekCy, peekR, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };

  const stepWipeSparks = () => {
    const sc = sparkCanvasRef.current;
    if (!sc) {
      sparkRafRef.current = null;
      return;
    }
    const sctx = sc.getContext('2d');
    if (!sctx) {
      sparkRafRef.current = null;
      return;
    }
    sctx.clearRect(0, 0, sc.width, sc.height);
    const list = wipeSparksRef.current;
    for (let i = list.length - 1; i >= 0; i -= 1) {
      const p = list[i];
      p.life += 1;
      if (p.life >= p.maxLife) {
        list.splice(i, 1);
        continue;
      }
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.03;
      const alpha = (1 - p.life / p.maxLife) * 0.92;
      sctx.save();
      sctx.globalAlpha = alpha;
      sctx.fillStyle = p.color;
      sctx.shadowColor = p.color;
      sctx.shadowBlur = 8;
      sctx.beginPath();
      sctx.arc(p.x, p.y, p.r * (1 - (p.life / p.maxLife) * 0.35), 0, Math.PI * 2);
      sctx.fill();
      sctx.restore();
    }
    if (list.length > 0) {
      sparkRafRef.current = requestAnimationFrame(stepWipeSparks);
    } else {
      sparkRafRef.current = null;
    }
  };

  const spawnWipeSparks = (x: number, y: number) => {
    const palette =
      occasionId === 'newyear'
        ? ['#FFF5C8', '#FFD068', '#FF9470']
        : occasionId === 'birthday'
          ? ['#FFF6EC', '#FFACBE', '#FFE292']
          : ['#FFFFFF', '#DDF2FF', '#FFE6A4'];
    const list = wipeSparksRef.current;
    for (let i = 0; i < 3; i += 1) {
      if (list.length > 48) list.shift();
      const ang = Math.random() * Math.PI * 2;
      const spd = 0.6 + Math.random() * 1.8;
      list.push({
        x: x + (Math.random() - 0.5) * 18,
        y: y + (Math.random() - 0.5) * 18,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 0.4,
        r: 1.6 + Math.random() * 2.1,
        life: 0,
        maxLife: 20 + Math.random() * 14,
        color: palette[Math.floor(Math.random() * palette.length)],
      });
    }
    if (sparkRafRef.current === null) {
      sparkRafRef.current = requestAnimationFrame(stepWipeSparks);
    }
  };

  useEffect(() => {
    paintWinterFrost();
    const onResize = () => {
      if (!startedWiping && !revealedRef.current) {
        paintWinterFrost();
      }
    };
    window.addEventListener('resize', onResize);
    return () => {
      window.removeEventListener('resize', onResize);
      if (sparkRafRef.current !== null) {
        cancelAnimationFrame(sparkRafRef.current);
        sparkRafRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [atmosphere, occasionId]);

  const triggerDissolve = () => {
    if (revealedRef.current) return;
    revealedRef.current = true;
    wipingRef.current = false;
    setDissolving(true);

    if (!musicStartedRef.current) {
      musicStartedRef.current = true;
      primeMobileInteractiveMedia();
      onStartMusic?.();
    }

    playUnboxRevealSound();
    try {
      if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
        navigator.vibrate([16, 28, 36]);
      }
    } catch {
      // Ignore safely
    }

    onRevealedRef.current();
  };

  const eraseSoftCircle = (ctx: CanvasRenderingContext2D, x: number, y: number, radius = 50) => {
    ctx.globalCompositeOperation = 'destination-out';
    const grad = ctx.createRadialGradient(x, y, radius * 0.18, x, y, radius);
    grad.addColorStop(0, 'rgba(0,0,0,1)');
    grad.addColorStop(0.58, 'rgba(0,0,0,0.78)');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
  };

  // Pure O(1) JS grid tracking (zero GPU->CPU getImageData readback stalls)
  const markWipedCells = (cx: number, cy: number, radius = 50) => {
    const { w, h } = sizeRef.current;
    const x0 = w * 0.15;
    const x1 = w * 0.85;
    const y0 = h * 0.15;
    const y1 = h * 0.8;
    const zoneW = Math.max(1, x1 - x0);
    const zoneH = Math.max(1, y1 - y0);
    const effR2 = (radius * 0.85) * (radius * 0.85);

    const colMin = Math.max(0, Math.floor(((cx - radius - x0) / zoneW) * 20));
    const colMax = Math.min(19, Math.floor(((cx + radius - x0) / zoneW) * 20));
    const rowMin = Math.max(0, Math.floor(((cy - radius - y0) / zoneH) * 20));
    const rowMax = Math.min(19, Math.floor(((cy + radius - y0) / zoneH) * 20));

    const grid = wipeGridRef.current;
    for (let row = rowMin; row <= rowMax; row++) {
      const gy = y0 + ((row + 0.5) / 20) * zoneH;
      const dy = gy - cy;
      for (let col = colMin; col <= colMax; col++) {
        const idx = row * 20 + col;
        if (grid[idx] === 1) continue;
        const gx = x0 + ((col + 0.5) / 20) * zoneW;
        const dx = gx - cx;
        if (dx * dx + dy * dy <= effR2) {
          grid[idx] = 1;
          wipedCountRef.current += 1;
        }
      }
    }

    if (wipedCountRef.current >= 72) {
      triggerDissolve();
    }
  };

  const wipeTo = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas || isLocked || revealedRef.current) return;
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;

    const x = ((clientX - rect.left) / rect.width) * canvas.width;
    const y = ((clientY - rect.top) / rect.height) * canvas.height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prev = lastPtRef.current ?? { x, y };
    const dx = x - prev.x;
    const dy = y - prev.y;
    const dist = Math.hypot(dx, dy);
    const steps = Math.max(1, Math.ceil(dist / 10));

    for (let i = 1; i <= steps; i++) {
      const t = i / steps;
      const px = prev.x + dx * t;
      const py = prev.y + dy * t;
      eraseSoftCircle(ctx, px, py, 52);
      markWipedCells(px, py, 52);
      if (i % 2 === 1) spawnWipeSparks(px, py);
    }
    lastPtRef.current = { x, y };

    const now = performance.now();
    if (now - lastSoundAtRef.current >= 75) {
      lastSoundAtRef.current = now;
      playScratchSparkleSound();
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={
        dissolving
          ? { opacity: 0, scale: 1.04 }
          : { opacity: 1, scale: 1 }
      }
      transition={{ duration: dissolving ? 0.45 : 0.3, ease: [0.22, 1, 0.36, 1] }}
      className={`fixed inset-0 z-30 select-none overflow-hidden ${
        dissolving ? 'pointer-events-none' : ''
      }`}
    >
      {/* Procedural Winter Condensation Canvas */}
      <canvas
        ref={canvasRef}
        onPointerDown={(e) => {
          if (isLocked || revealedRef.current) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          wipingRef.current = true;
          lastPtRef.current = null;
          setStartedWiping(true);
          if (!musicStartedRef.current) {
            musicStartedRef.current = true;
            primeMobileInteractiveMedia();
            onStartMusic?.();
          }
          wipeTo(e.clientX, e.clientY);
        }}
        onPointerMove={(e) => {
          if (!wipingRef.current) return;
          wipeTo(e.clientX, e.clientY);
        }}
        onPointerUp={() => {
          wipingRef.current = false;
          lastPtRef.current = null;
        }}
        onPointerCancel={() => {
          wipingRef.current = false;
          lastPtRef.current = null;
        }}
        style={{ touchAction: 'none' }}
        className={`h-full w-full ${isLocked ? 'cursor-default' : 'cursor-pointer'}`}
      />

      {/* Real-time Wipe Sparkle Burst Canvas */}
      <canvas
        ref={sparkCanvasRef}
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 h-full w-full"
      />

      {/* Gentle Breathing Warmth Halo behind Peep-Glow Window before wiping */}
      <motion.div
        aria-hidden="true"
        animate={{
          opacity: startedWiping || dissolving ? 0 : [0.35, 0.72, 0.35],
          scale: [0.96, 1.06, 0.96],
        }}
        transition={{ duration: 3.2, repeat: Infinity, ease: 'easeInOut' }}
        style={{
          background:
            occasionId === 'newyear'
              ? 'radial-gradient(circle, rgba(255,212,118,0.42) 0%, rgba(255,212,118,0) 68%)'
              : occasionId === 'birthday'
                ? 'radial-gradient(circle, rgba(255,196,216,0.44) 0%, rgba(255,196,216,0) 68%)'
                : 'radial-gradient(circle, rgba(255,226,162,0.36) 0%, rgba(255,226,162,0) 68%)',
        }}
        className="pointer-events-none fixed left-1/2 top-[44%] h-64 w-64 -translate-x-1/2 -translate-y-1/2 rounded-full blur-2xl"
      />

      {/* Minimal Floating Calligraphy Prompt (fades smoothly once user begins wiping) */}
      <div
        className={`pointer-events-none fixed inset-0 flex flex-col items-center justify-between px-6 py-10 transition-opacity duration-500 ${
          startedWiping || dissolving ? 'opacity-0' : 'opacity-100'
        }`}
      >
        <div className="mt-4 text-center">
          <p
            className={`text-[10.5px] font-semibold tracking-[0.28em] uppercase ${
              occasionId === 'newyear'
                ? 'text-[#5C1216]/75'
                : occasionId === 'birthday'
                  ? 'text-[#6E263D]/75'
                  : 'text-[#1A2B42]/70'
            }`}
          >
            {pack.unboxTopStamp}
          </p>
          <h1
            className={`font-serif-cn mt-2 text-2xl font-bold tracking-wide drop-shadow-[0_1px_10px_rgba(255,255,255,0.65)] ${
              occasionId === 'newyear'
                ? 'text-[#44090C]'
                : occasionId === 'birthday'
                  ? 'text-[#52182C]'
                  : 'text-[#132238]'
            }`}
          >
            {cleanFrom ? `来自 ${cleanFrom} 的${pack.unboxLetterNoun}` : pack.unboxHeadingSelf}
          </h1>
          <p
            className={`mt-1 text-sm font-medium ${
              occasionId === 'newyear'
                ? 'text-[#5E1418]/85'
                : occasionId === 'birthday'
                  ? 'text-[#6E263D]/85'
                  : 'text-[#1D324E]/80'
            }`}
          >
            致 {cleanTo}
          </p>
        </div>

        {/* Center Animated Fingertip Wipe Hint OR Time-Lock Plaque */}
        {isLocked ? (
          <div className="pointer-events-auto flex flex-col items-center gap-3 rounded-3xl border border-white/50 bg-white/60 px-6 py-5 text-center text-[#17283F] shadow-xl backdrop-blur-xl">
            <div className="inline-flex items-center gap-2 text-xs font-semibold">
              <Clock className="h-4 w-4" />
              <span>
                {lockLabel} · <strong className="font-mono">{remainingText}</strong>
              </span>
            </div>
            {onBypassLock && (
              <button
                type="button"
                onClick={onBypassLock}
                className={`cursor-pointer rounded-full px-4 py-1.5 text-xs font-semibold transition active:scale-95 ${ui.ctaButtonClass}`}
              >
                {isPreviewMode ? '提前体验擦窗效果' : '迫不及待？点击提前吹散窗雾'}
              </button>
            )}
          </div>
        ) : (
          <div className="flex flex-col items-center gap-3 text-center">
            <div className="relative flex h-16 w-40 items-center justify-center">
              <motion.div
                animate={{
                  x: [-42, 36, -18, 42, -42],
                  y: [6, -8, 10, -4, 6],
                  scale: [1, 1.06, 0.96, 1.04, 1],
                }}
                transition={{ duration: 3.4, repeat: Infinity, ease: 'easeInOut' }}
                className="flex h-10 w-10 items-center justify-center rounded-full border border-white/80 bg-white/45 text-[#17283F] shadow-[0_6px_22px_rgba(255,255,255,0.65)] backdrop-blur-md"
              >
                <Sparkles className="h-4 w-4" />
              </motion.div>
            </div>
            <p className="font-serif-cn rounded-full border border-white/55 bg-white/45 px-4 py-1.5 text-xs font-semibold tracking-wider text-[#17283F] shadow-sm backdrop-blur-md">
              {pack.unboxWipeHint}
            </p>
          </div>
        )}

        <div aria-hidden="true" className="h-10" />
      </div>

      {/* Persistent Bottom Quick-Clear Pill (stays clickable while user wipes until dissolved) */}
      {!isLocked && (
        <div
          className={`pointer-events-none fixed inset-x-0 bottom-8 flex justify-center px-6 transition-opacity duration-300 ${
            dissolving ? 'opacity-0' : 'opacity-100'
          }`}
        >
          <button
            type="button"
            onClick={triggerDissolve}
            className="pointer-events-auto inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#17283F]/15 bg-white/55 px-4 py-2 text-[11px] font-medium text-[#17283F]/85 shadow-sm backdrop-blur-md transition hover:bg-white/80 active:scale-95"
          >
            <Wind className="h-3.5 w-3.5" />
            <span>{startedWiping ? pack.unboxQuickClearStarted : pack.unboxQuickClear}</span>
          </button>
        </div>
      )}
    </motion.div>
  );
};
