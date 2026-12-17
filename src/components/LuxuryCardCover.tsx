import React, { useRef, useState } from 'react';
import { motion } from 'motion/react';
import { ATMOSPHERE_UI } from '../data/atmosphere';
import { getFilterById } from '../data/filters';
import { getStickerById } from '../data/stickers';
import type { AtmosphereId, FilterId, StickerInstance } from '../types/studio';

interface LuxuryCardCoverProps {
  artworkUrl: string;
  filterId: FilterId;
  atmosphere: AtmosphereId;
  stickers?: StickerInstance[];
  toName: string;
  fromName: string;
  mode: 'studio' | 'unbox';
  onOpenCard: (clientX?: number, clientY?: number) => void;
  onSwipePreset?: (dir: -1 | 1) => void;
}

const COVER_FRAME_STYLES: Record<
  AtmosphereId,
  {
    cardRing: string;
    stackBg: string;
    goldAccent: string;
    edgeSheen: string;
  }
> = {
  aurora: {
    cardRing: 'ring-[#9AC8FF]/40 bg-[#0E1E34]',
    stackBg: 'bg-[#DCE8F6]',
    goldAccent: 'border-[#B8D7FA]/45 text-[#E8F3FF]',
    edgeSheen: 'from-[#A8D5FF]/20 via-transparent to-black/35',
  },
  cafe: {
    cardRing: 'ring-[#DFB97A]/55 bg-[#462614]',
    stackBg: 'bg-[#F5EAD7]',
    goldAccent: 'border-[#E6C485]/50 text-[#FFF5E2]',
    edgeSheen: 'from-[#FFE5B0]/25 via-transparent to-black/30',
  },
  market: {
    cardRing: 'ring-[#D4B06A]/48 bg-[#132E23]',
    stackBg: 'bg-[#EFE6D4]',
    goldAccent: 'border-[#E4C27D]/50 text-[#FAF2E1]',
    edgeSheen: 'from-[#FFE2A6]/22 via-transparent to-black/35',
  },
  velvet: {
    cardRing: 'ring-[#DFAF68]/50 bg-[#3B0D14]',
    stackBg: 'bg-[#F2E3CE]',
    goldAccent: 'border-[#EAC17B]/50 text-[#FCEFD8]',
    edgeSheen: 'from-[#FFD99C]/22 via-transparent to-black/40',
  },
  newyear: {
    cardRing: 'ring-[#F2C76E]/58 bg-[#4E090D]',
    stackBg: 'bg-[#F8E7C8]',
    goldAccent: 'border-[#F5CF7B]/58 text-[#FFF4D2]',
    edgeSheen: 'from-[#FFE4A0]/26 via-transparent to-black/38',
  },
  birthday: {
    cardRing: 'ring-[#F2A7BA]/58 bg-[#6F2D43]',
    stackBg: 'bg-[#FBEAEF]',
    goldAccent: 'border-[#F8D0DC]/60 text-[#FFF8FA]',
    edgeSheen: 'from-[#FFF3E2]/28 via-transparent to-[#4A1728]/30',
  },
};

export const LuxuryCardCover: React.FC<LuxuryCardCoverProps> = ({
  artworkUrl,
  filterId,
  atmosphere,
  stickers = [],
  toName,
  fromName,
  mode,
  onOpenCard,
  onSwipePreset,
}) => {
  const ui = ATMOSPHERE_UI[atmosphere];
  const frame = COVER_FRAME_STYLES[atmosphere];
  const cssFilter = getFilterById(filterId).cssFilter;

  const [tilt, setTilt] = useState({ rx: 0, ry: 0, gx: 50, gy: 35 });
  const dragRef = useRef<{ active: boolean; x: number; y: number; time: number }>({
    active: false,
    x: 0,
    y: 0,
    time: 0,
  });

  const cleanTo = toName.trim() || 'Someone Special';
  const cleanFrom = fromName.trim();

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    dragRef.current = {
      active: true,
      x: e.clientX,
      y: e.clientY,
      time: performance.now(),
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / Math.max(1, rect.width);
    const ny = (e.clientY - rect.top) / Math.max(1, rect.height);
    setTilt({
      rx: -(ny - 0.5) * 9,
      ry: (nx - 0.5) * 11,
      gx: Math.round(nx * 100),
      gy: Math.round(ny * 100),
    });
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current.active) return;
    const dx = e.clientX - dragRef.current.x;
    const dy = e.clientY - dragRef.current.y;
    const dt = performance.now() - dragRef.current.time;
    dragRef.current.active = false;
    setTilt({ rx: 0, ry: 0, gx: 50, gy: 35 });

    if (
      mode === 'studio' &&
      onSwipePreset &&
      Math.abs(dx) >= 60 &&
      dt < 450 &&
      Math.abs(dx) > Math.abs(dy) * 1.3
    ) {
      onSwipePreset(dx < 0 ? 1 : -1);
      return;
    }

    if (Math.abs(dx) < 12 && Math.abs(dy) < 12 && dt < 380) {
      onOpenCard(e.clientX, e.clientY);
    }
  };

  return (
    <div className="relative mx-auto w-full max-w-[318px] px-1">
      {/* Subtle Stacked Ivory Inner Pages Peeking on Right Edge (Real Folded Cardstock Feel) */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-y-2 right-0 left-3 translate-x-1 rounded-[26px] opacity-85 shadow-lg ${frame.stackBg}`}
      />
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-y-1 right-0.5 left-2 translate-x-0.5 rounded-[26px] opacity-95 shadow-md ${frame.stackBg}`}
      />

      {/* Primary Interactive 3D Folded Cover Card */}
      <motion.div
        role="button"
        tabIndex={0}
        aria-label="翻开圣诞立体贺卡"
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onOpenCard();
          }
        }}
        initial={{ opacity: 0, scale: 0.94, y: 12 }}
        animate={{
          opacity: 1,
          scale: 1,
          y: 0,
          rotateX: tilt.rx,
          rotateY: tilt.ry,
        }}
        whileTap={{ scale: 0.98 }}
        transition={{ type: 'spring', stiffness: 280, damping: 24 }}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={() => {
          dragRef.current.active = false;
          setTilt({ rx: 0, ry: 0, gx: 50, gy: 35 });
        }}
        onPointerLeave={() => setTilt({ rx: 0, ry: 0, gx: 50, gy: 35 })}
        style={{ perspective: 1000, transformStyle: 'preserve-3d', touchAction: 'pan-y' }}
        className={`relative aspect-[3/4] w-full cursor-pointer overflow-hidden rounded-[26px] shadow-[0_28px_72px_rgba(4,8,18,0.58)] ring-1 select-none ${frame.cardRing}`}
      >
        {/* Artwork Surface */}
        <img
          src={artworkUrl}
          alt="圣诞贺卡封面插画"
          draggable={false}
          style={{ filter: cssFilter }}
          className="h-full w-full select-none object-cover"
        />

        {/* Custom Stickers Overlay */}
        {stickers.map((st) => {
          const preset = getStickerById(st.presetId);
          if (!preset) return null;
          return (
            <img
              key={st.uid}
              src={preset.dataUrl}
              alt={preset.name}
              draggable={false}
              style={{
                left: `${st.x}%`,
                top: `${st.y}%`,
                transform: `translate(-50%, -50%) scale(${st.scale * 0.78}) rotate(${st.rotation}deg)`,
              }}
              className="pointer-events-none absolute h-14 w-14 select-none object-contain drop-shadow-lg"
            />
          );
        })}

        {/* Spine Crease Shadow on Left Edge + Embossed Inner Gold Frame */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-0 w-4 bg-gradient-to-r from-black/35 via-black/10 to-transparent"
        />
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-3 rounded-[18px] border ${frame.goldAccent}`}
        />

        {/* Tilt-Reactive Specular Holographic Sheen */}
        <div
          aria-hidden="true"
          style={{
            background: `radial-gradient(circle at ${tilt.gx}% ${tilt.gy}%, rgba(255,248,225,0.22) 0%, rgba(255,255,255,0) 58%)`,
          }}
          className="pointer-events-none absolute inset-0 transition-opacity duration-200"
        />
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-0 bg-gradient-to-br ${frame.edgeSheen}`}
        />

        {/* Top Crest Pill */}
        <div className="pointer-events-none absolute inset-x-0 top-5 flex justify-center">
          <span className="rounded-full border border-white/25 bg-black/35 px-3 py-0.5 text-[9.5px] font-semibold tracking-[0.24em] text-[#FFF4DC] backdrop-blur-md">
            MERRY CHRISTMAS · 2026
          </span>
        </div>

        {/* Bottom Editorial Ribbon */}
        <div className="pointer-events-none absolute inset-x-4 bottom-4 flex items-end justify-between gap-2 rounded-2xl border border-white/18 bg-black/40 px-3.5 py-2.5 text-white backdrop-blur-md">
          <div className="min-w-0">
            <p className="text-[9px] tracking-[0.2em] uppercase text-white/65">Winter Keepsake</p>
            <p className="font-display truncate text-sm font-semibold italic text-[#FFF7E6]">
              For {cleanTo}
            </p>
          </div>
          {cleanFrom && (
            <p className={`font-serif-cn shrink-0 text-[11px] font-medium opacity-90 ${ui.sealAccentTextClass}`}>
              — {cleanFrom}
            </p>
          )}
        </div>

        {/* Tactile Bottom-Right Page-Turn Curled Corner Hint */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-0 right-0 h-10 w-10 overflow-hidden"
        >
          <div
            className="absolute bottom-0 right-0 h-10 w-10 bg-gradient-to-tl from-black/35 via-black/10 to-transparent"
            style={{ clipPath: 'polygon(100% 0, 100% 100%, 0 100%)' }}
          />
          <div
            className="absolute bottom-0 right-0 h-9 w-9 animate-pulse bg-gradient-to-br from-[#FFFDF7] via-[#F4E7CF] to-[#DEC599] shadow-[-3px_-3px_10px_rgba(0,0,0,0.35)]"
            style={{ clipPath: 'polygon(0 100%, 100% 0, 100% 100%)' }}
          />
        </div>
      </motion.div>
    </div>
  );
};
