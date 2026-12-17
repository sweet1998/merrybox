import React, { useEffect, useRef } from 'react';
import type { AtmosphereId } from '../types/studio';

interface MagicCursorTrailProps {
  atmosphere: AtmosphereId;
}

interface TrailParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  maxLife: number;
  color: string;
  star: boolean;
}

const TRAIL_PALETTES: Record<AtmosphereId, string[]> = {
  aurora: ['#E6F4FF', '#9CD1FF', '#FFE8AA'],
  cafe: ['#FFF4D8', '#F2C572', '#E5955D'],
  market: ['#FFF5DC', '#E8C26D', '#E67A6E'],
  velvet: ['#FFF3D6', '#E8C56E', '#F5A69E'],
  newyear: ['#FFF2C2', '#F7C45A', '#FF725E'],
  birthday: ['#FFF4E8', '#F7A4BC', '#F5CE7A'],
};

export const MagicCursorTrail: React.FC<MagicCursorTrailProps> = ({ atmosphere }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const atmosphereRef = useRef(atmosphere);
  atmosphereRef.current = atmosphere;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const particles: TrailParticle[] = [];
    let rafId: number | null = null;
    let lastSpawnX = -999;
    let lastSpawnY = -999;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = window.innerWidth;
      const h = window.innerHeight;
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const spawnParticles = (x: number, y: number, count: number) => {
      const palette = TRAIL_PALETTES[atmosphereRef.current];
      for (let i = 0; i < count; i += 1) {
        if (particles.length >= 36) particles.shift();
        particles.push({
          x: x + (Math.random() - 0.5) * 8,
          y: y + (Math.random() - 0.5) * 8,
          vx: (Math.random() - 0.5) * 0.7,
          vy: 0.35 + Math.random() * 0.65,
          size: 2.2 + Math.random() * 2.6,
          life: 0,
          maxLife: 34 + Math.random() * 14,
          color: palette[Math.floor(Math.random() * palette.length)],
          star: i % 2 === 0,
        });
      }
      if (rafId === null) {
        rafId = requestAnimationFrame(tick);
      }
    };

    const drawFourPointStar = (x: number, y: number, r: number) => {
      ctx.beginPath();
      ctx.moveTo(x, y - r);
      ctx.quadraticCurveTo(x + r * 0.18, y - r * 0.18, x + r, y);
      ctx.quadraticCurveTo(x + r * 0.18, y + r * 0.18, x, y + r);
      ctx.quadraticCurveTo(x - r * 0.18, y + r * 0.18, x - r, y);
      ctx.quadraticCurveTo(x - r * 0.18, y - r * 0.18, x, y - r);
      ctx.closePath();
      ctx.fill();
    };

    const tick = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      ctx.clearRect(0, 0, w, h);

      for (let i = particles.length - 1; i >= 0; i -= 1) {
        const p = particles[i];
        p.life += 1;
        if (p.life >= p.maxLife) {
          particles.splice(i, 1);
          continue;
        }
        p.x += p.vx;
        p.y += p.vy;
        const progress = p.life / p.maxLife;
        const alpha = (1 - progress) * 0.78;
        const r = p.size * (1 - progress * 0.45);

        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = p.color;
        ctx.shadowColor = p.color;
        ctx.shadowBlur = 8;

        if (p.star) {
          drawFourPointStar(p.x, p.y, r * 1.45);
        } else {
          ctx.beginPath();
          ctx.arc(p.x, p.y, r * 0.65, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      if (particles.length > 0) {
        rafId = requestAnimationFrame(tick);
      } else {
        rafId = null;
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      const dx = e.clientX - lastSpawnX;
      const dy = e.clientY - lastSpawnY;
      if (dx * dx + dy * dy < 49) return;
      lastSpawnX = e.clientX;
      lastSpawnY = e.clientY;
      spawnParticles(e.clientX, e.clientY, 1 + (Math.random() > 0.45 ? 1 : 0));
    };

    const onPointerDown = (e: PointerEvent) => {
      lastSpawnX = e.clientX;
      lastSpawnY = e.clientY;
      spawnParticles(e.clientX, e.clientY, 4);
    };

    window.addEventListener('resize', resize, { passive: true });
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerdown', onPointerDown, { passive: true });

    return () => {
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerdown', onPointerDown);
      if (rafId !== null) cancelAnimationFrame(rafId);
      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-20 h-full w-full"
    />
  );
};
