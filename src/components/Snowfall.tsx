import React, { useEffect, useRef } from 'react';
import type { AtmosphereId, ParticleMode } from '../types/studio';
import { playSnowChimeSound } from '../utils/musicBox';

export interface SnowStormTrigger {
  id: number;
  x?: number;
  y?: number;
}

interface SnowfallProps {
  stormTrigger?: SnowStormTrigger | null;
  atmosphere?: AtmosphereId;
  particleMode?: ParticleMode;
  onStormChange?: (active: boolean) => void;
  onShakeDetected?: () => void;
}

const CONFETTI_PALETTE = [
  'rgba(255, 198, 130,',
  'rgba(246, 152, 178,',
  'rgba(164, 218, 255,',
  'rgba(255, 232, 168,',
];

interface Flake {
  x: number;
  y: number;
  r: number;
  vy: number;
  vx: number;
  alpha: number;
  phase: number;
  layer: 0 | 1 | 2;
  gold: boolean;
  tintIndex: number;
  burst: boolean;
  ambient: boolean;
  life: number;
  maxLife: number;
}

const AMBIENT_COUNT = 18;

/**
 * Dual-layer Canvas particles:
 * 1. Calm always-on ambient breathing motes (~18 subtle snow/sparks/confetti) so frame 0 feels alive
 *    without cluttering typography or straining mobile WebViews.
 * 2. High-energy 5.2-second celebratory burst on emotional beats (card open, seal, double-tap, shake).
 */
export const Snowfall: React.FC<SnowfallProps> = ({
  stormTrigger = null,
  atmosphere = 'aurora',
  particleMode = 'snow',
  onStormChange,
  onShakeDetected,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stormUntilRef = useRef<number>(0);
  const stormActiveRef = useRef<boolean>(false);
  const lastTriggerIdRef = useRef<number>(0);
  const flakesRef = useRef<Flake[]>([]);
  const atmosphereRef = useRef(atmosphere);
  const particleModeRef = useRef(particleMode);
  const onStormChangeRef = useRef(onStormChange);
  const onShakeRef = useRef(onShakeDetected);
  atmosphereRef.current = atmosphere;
  particleModeRef.current = particleMode;
  onStormChangeRef.current = onStormChange;
  onShakeRef.current = onShakeDetected;

  const makeFlake = (
    w: number,
    h: number,
    options?: {
      x?: number;
      y?: number;
      burst?: boolean;
      ambient?: boolean;
      gold?: boolean;
      layer?: 0 | 1 | 2;
      spawnTop?: boolean;
    }
  ): Flake => {
    const isAmbient = Boolean(options?.ambient);
    const layer =
      options?.layer ??
      ((isAmbient
        ? Math.random() < 0.65
          ? 0
          : 1
        : Math.random() < 0.25
          ? 2
          : Math.random() < 0.58
            ? 1
            : 0) as 0 | 1 | 2);
    const radiusByLayer = isAmbient
      ? [1.5 + Math.random() * 1.1, 2.4 + Math.random() * 1.3, 3.4 + Math.random() * 1.5]
      : [2.0 + Math.random() * 1.4, 3.2 + Math.random() * 2.2, 5.4 + Math.random() * 3.2];
    const speedByLayer = isAmbient
      ? [0.28 + Math.random() * 0.26, 0.44 + Math.random() * 0.34, 0.65 + Math.random() * 0.4]
      : [0.7 + Math.random() * 0.5, 1.2 + Math.random() * 0.8, 1.8 + Math.random() * 1.1];
    const angle = Math.random() * Math.PI * 2;
    const burstSpeed = 1.6 + Math.random() * 3.4;

    return {
      x: options?.x ?? Math.random() * w,
      y: options?.y ?? (options?.spawnTop ? -12 : Math.random() * h),
      r: options?.gold
        ? isAmbient
          ? 1.7 + Math.random() * 1.6
          : 2.1 + Math.random() * 2.4
        : radiusByLayer[layer],
      vx: options?.burst ? Math.cos(angle) * burstSpeed : (Math.random() - 0.5) * (isAmbient ? 0.24 : 0.4),
      vy: options?.burst ? Math.sin(angle) * burstSpeed - 0.7 : speedByLayer[layer],
      alpha: isAmbient
        ? options?.gold
          ? 0.46 + Math.random() * 0.24
          : 0.32 + Math.random() * 0.24
        : options?.gold
          ? 0.9
          : 0.65 + Math.random() * 0.25,
      phase: Math.random() * Math.PI * 2,
      layer,
      gold: Boolean(options?.gold),
      tintIndex: Math.floor(Math.random() * CONFETTI_PALETTE.length),
      burst: Boolean(options?.burst),
      ambient: isAmbient,
      life: 0,
      maxLife: options?.burst ? 95 + Math.random() * 45 : 220 + Math.random() * 120,
    };
  };

  useEffect(() => {
    if (!stormTrigger || stormTrigger.id === lastTriggerIdRef.current) return;
    lastTriggerIdRef.current = stormTrigger.id;

    stormUntilRef.current = performance.now() + 5200;
    if (!stormActiveRef.current) {
      stormActiveRef.current = true;
      onStormChangeRef.current?.(true);
    }

    playSnowChimeSound();
    try {
      if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
        navigator.vibrate(20);
      }
    } catch {
      // Ignore safely
    }

    const w = window.innerWidth || 390;
    const h = window.innerHeight || 844;
    const bx = stormTrigger.x ?? w / 2;
    const by = stormTrigger.y ?? h * 0.36;

    for (let i = 0; i < 24; i += 1) {
      flakesRef.current.push(
        makeFlake(w, h, {
          x: bx,
          y: by,
          burst: true,
          gold: i % 2 === 0,
          layer: i % 2 === 0 ? 2 : 1,
        })
      );
    }
  }, [stormTrigger]);

  useEffect(() => {
    if (typeof window === 'undefined' || !('DeviceMotionEvent' in window)) return;
    let lastShakeAt = 0;
    let lastMag = 0;

    const handleMotion = (event: DeviceMotionEvent) => {
      const acc = event.accelerationIncludingGravity;
      if (!acc) return;
      const x = acc.x ?? 0;
      const y = acc.y ?? 0;
      const z = acc.z ?? 0;
      const mag = Math.sqrt(x * x + y * y + z * z);
      const delta = Math.abs(mag - lastMag);
      lastMag = mag;

      const now = Date.now();
      if (delta > 16 && now - lastShakeAt > 1800) {
        lastShakeAt = now;
        onShakeRef.current?.();
      }
    };

    window.addEventListener('devicemotion', handleMotion);
    return () => window.removeEventListener('devicemotion', handleMotion);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let width = window.innerWidth;
    let height = window.innerHeight;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener('resize', resize);

    if (reducedMotion) {
      return () => window.removeEventListener('resize', resize);
    }

    if (flakesRef.current.length === 0) {
      for (let i = 0; i < AMBIENT_COUNT; i += 1) {
        flakesRef.current.push(
          makeFlake(width, height, {
            ambient: true,
            gold: i % 3 === 0,
          })
        );
      }
    }

    let rafId = 0;
    const render = (now: number) => {
      const isStorm = now < stormUntilRef.current;
      if (!isStorm && stormActiveRef.current) {
        stormActiveRef.current = false;
        onStormChangeRef.current?.(false);
      }

      const list = flakesRef.current;

      if (isStorm && list.length < 72) {
        for (let i = 0; i < 2 && list.length < 72; i += 1) {
          list.push(
            makeFlake(width, height, {
              spawnTop: true,
              gold:
                atmosphereRef.current === 'cafe' || atmosphereRef.current === 'newyear'
                  ? Math.random() < 0.48
                  : Math.random() < 0.3,
            })
          );
        }
      } else if (!isStorm) {
        const ambientCount = list.reduce((acc, item) => acc + (item.ambient ? 1 : 0), 0);
        if (ambientCount < AMBIENT_COUNT) {
          list.push(
            makeFlake(width, height, {
              ambient: true,
              spawnTop: true,
              gold: Math.random() < 0.38,
            })
          );
        }
      }

      if (list.length === 0) {
        ctx.clearRect(0, 0, width, height);
        rafId = requestAnimationFrame(render);
        return;
      }

      ctx.clearRect(0, 0, width, height);
      const windX = Math.sin(now * 0.0012) * 0.55 + 0.32;
      const isCafe = atmosphereRef.current === 'cafe';
      const isAurora = atmosphereRef.current === 'aurora';

      for (let i = list.length - 1; i >= 0; i -= 1) {
        const f = list[i];
        f.life += 1;

        if (f.burst) {
          f.vx *= 0.97;
          f.vy = f.vy * 0.97 + 0.04;
          f.x += f.vx;
          f.y += f.vy;
          if (f.life >= f.maxLife || f.y > height + 20) {
            list.splice(i, 1);
            continue;
          }
        } else {
          f.phase += f.ambient ? 0.015 : 0.02;
          f.x +=
            f.vx +
            windX * (f.ambient ? 0.28 : 0.45 + f.layer * 0.4) +
            Math.sin(f.phase) * (f.ambient ? 0.18 : 0.28);
          f.y += f.vy * (f.ambient ? 1.05 : 1.35);

          if (f.y > height + 16 || f.x < -30 || f.x > width + 30) {
            if (isStorm || f.ambient) {
              f.x = Math.random() * width;
              f.y = -12;
            } else {
              list.splice(i, 1);
              continue;
            }
          }
        }

        const fadeOut = f.burst
          ? Math.max(0, 1 - f.life / f.maxLife)
          : !f.ambient && !isStorm
            ? Math.max(0, 1 - (now - stormUntilRef.current) / 1400)
            : 1;

        if (fadeOut <= 0.01) {
          list.splice(i, 1);
          continue;
        }

        const alpha = f.alpha * fadeOut;
        const mode = particleModeRef.current;

        if (mode === 'confetti') {
          ctx.save();
          ctx.translate(f.x, f.y);
          ctx.rotate(f.phase * 1.4);
          const prefix = CONFETTI_PALETTE[f.tintIndex % CONFETTI_PALETTE.length];
          ctx.fillStyle = `${prefix} ${alpha.toFixed(3)})`;
          ctx.fillRect(-f.r * 0.9, -f.r * 0.45, f.r * 1.8, f.r * 0.9);
          ctx.restore();
          continue;
        }

        const grad = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, f.r);
        if (mode === 'spark' || f.gold) {
          grad.addColorStop(
            0,
            mode === 'spark'
              ? `rgba(255, 244, 206, ${alpha})`
              : isCafe
                ? `rgba(198, 146, 52, ${alpha})`
                : isAurora
                  ? `rgba(182, 232, 255, ${alpha})`
                  : `rgba(255, 240, 194, ${alpha})`
          );
          grad.addColorStop(
            0.55,
            mode === 'spark'
              ? `rgba(246, 186, 86, ${alpha * 0.65})`
              : isAurora
                ? `rgba(126, 224, 220, ${alpha * 0.5})`
                : `rgba(212, 175, 106, ${alpha * 0.55})`
          );
          grad.addColorStop(1, 'rgba(212, 175, 106, 0)');
        } else {
          grad.addColorStop(0, `rgba(255, 254, 250, ${alpha})`);
          grad.addColorStop(0.55, isCafe ? `rgba(220, 214, 206, ${alpha * 0.55})` : `rgba(235, 245, 255, ${alpha * 0.45})`);
          grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
        }

        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fill();
      }

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-30"
    />
  );
};
