import React, { useRef } from 'react';
import { motion } from 'motion/react';
import type { AtmosphereId } from '../types/studio';

interface PedestalPeekNoteProps {
  mode: 'studio' | 'unbox';
  revealStage: 0 | 1 | 2 | 3;
  atmosphere: AtmosphereId;
  toName: string;
  fromName: string;
  onPullOut: () => void;
}

const PEEK_PALETTES: Record<
  AtmosphereId,
  {
    paperClass: string;
    borderClass: string;
    inkClass: string;
    subInkClass: string;
    ribbonClass: string;
    foilEdgeClass: string;
  }
> = {
  aurora: {
    paperClass: 'bg-gradient-to-b from-[#E5EEF9] via-[#EFF5FC] to-[#F6FAFF]',
    borderClass: 'border-[#8EB2DC]/55',
    inkClass: 'text-[#1E3F6B]',
    subInkClass: 'text-[#4B6F99]',
    ribbonClass: 'bg-gradient-to-r from-[#8EB5E0] to-[#CFE4FA]',
    foilEdgeClass: 'from-[#DCE9F8] to-[#9FBCE0]',
  },
  cafe: {
    paperClass: 'bg-gradient-to-b from-[#EFE3CE] via-[#F7EFE0] to-[#FCF7EE]',
    borderClass: 'border-[#C89B4E]/55',
    inkClass: 'text-[#7C2D22]',
    subInkClass: 'text-[#7C5A38]',
    ribbonClass: 'bg-gradient-to-r from-[#C89B4E] to-[#F3D79B]',
    foilEdgeClass: 'from-[#F7DFAA] to-[#C89640]',
  },
  market: {
    paperClass: 'bg-gradient-to-b from-[#EAE0CB] via-[#F4ECDA] to-[#FAF4E8]',
    borderClass: 'border-[#BA9046]/55',
    inkClass: 'text-[#742922]',
    subInkClass: 'text-[#6D5538]',
    ribbonClass: 'bg-gradient-to-r from-[#BA9046] to-[#EED18B]',
    foilEdgeClass: 'from-[#F1D592] to-[#BA8B38]',
  },
  velvet: {
    paperClass: 'bg-gradient-to-b from-[#EFE3CE] via-[#F8EFE0] to-[#FCF7EC]',
    borderClass: 'border-[#D4AA5E]/60',
    inkClass: 'text-[#861C22]',
    subInkClass: 'text-[#7C4D3B]',
    ribbonClass: 'bg-gradient-to-r from-[#A6252B] to-[#D94A4E]',
    foilEdgeClass: 'from-[#F6DC9C] to-[#C4943A]',
  },
  newyear: {
    paperClass: 'bg-gradient-to-b from-[#F9EAD0] via-[#FDF5E5] to-[#FFFDF6]',
    borderClass: 'border-[#D8A24A]/60',
    inkClass: 'text-[#A61C1B]',
    subInkClass: 'text-[#8C5B32]',
    ribbonClass: 'bg-gradient-to-r from-[#B81D20] to-[#E6493E]',
    foilEdgeClass: 'from-[#FCE4A2] to-[#CF9436]',
  },
  birthday: {
    paperClass: 'bg-gradient-to-b from-[#FBE8EE] via-[#FFF3F6] to-[#FFFCFA]',
    borderClass: 'border-[#E095A8]/55',
    inkClass: 'text-[#B43354]',
    subInkClass: 'text-[#8C5A68]',
    ribbonClass: 'bg-gradient-to-r from-[#D95B7A] to-[#F29CB0]',
    foilEdgeClass: 'from-[#FFE4B8] to-[#E6A4B6]',
  },
};

export const PedestalPeekNote: React.FC<PedestalPeekNoteProps> = ({
  mode,
  revealStage,
  atmosphere,
  toName,
  fromName,
  onPullOut,
}) => {
  const dragStartYRef = useRef<number | null>(null);
  const p = PEEK_PALETTES[atmosphere];
  const cleanTo = toName.trim();
  const cleanFrom = fromName.trim();

  const heightClass =
    revealStage === 0
      ? 'h-5'
      : revealStage === 1
        ? 'h-9'
        : revealStage === 2
          ? 'h-12'
          : 'min-h-[50px] py-2';

  const canPull = mode === 'studio' || revealStage === 3;

  const studioLabel = cleanTo ? `给 ${cleanTo} 藏好的信 · 拉出来改 ✉️` : '悄悄压着一封信 · 拉出来写 ✉️';
  const unboxLabel =
    revealStage === 3
      ? `抽出 ${cleanFrom || 'TA'} 藏好的信 ✉️`
      : revealStage === 2
        ? `好像藏着一封信 & 礼物券…`
        : revealStage === 1
          ? `Dear ${cleanTo || 'Friend'}…`
          : '';

  return (
    <div className="relative z-20 -mt-5 flex w-full justify-center px-4">
      <motion.button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onPullOut();
        }}
        onPointerDown={(e) => {
          e.stopPropagation();
          dragStartYRef.current = e.clientY;
        }}
        onPointerUp={(e) => {
          e.stopPropagation();
          if (dragStartYRef.current === null) return;
          const dy = Math.abs(e.clientY - dragStartYRef.current);
          dragStartYRef.current = null;
          if (dy >= 24) onPullOut();
        }}
        onPointerCancel={() => {
          dragStartYRef.current = null;
        }}
        initial={{ y: -8, opacity: 0 }}
        animate={
          mode === 'unbox' && revealStage === 3
            ? { y: [0, 4, 0], opacity: 1 }
            : { y: [0, 3, 0], opacity: 1 }
        }
        transition={
          mode === 'unbox' && revealStage === 3
            ? { y: { repeat: Infinity, duration: 2.2, ease: 'easeInOut' }, opacity: { duration: 0.3 } }
            : { y: { duration: 0.9, delay: 0.6, ease: 'easeInOut' }, opacity: { duration: 0.35 } }
        }
        whileHover={{ y: 3 }}
        whileTap={{ scale: 0.97 }}
        style={{ touchAction: 'none' }}
        aria-label={mode === 'studio' ? studioLabel : unboxLabel || '底座下压着的圣诞来信'}
        className={`cotton-paper relative flex w-[264px] -rotate-[1.2deg] cursor-pointer flex-col items-center justify-end overflow-visible rounded-b-2xl rounded-t-sm border border-t-0 px-4 shadow-[0_14px_28px_rgba(4,8,18,0.42)] transition-[height,padding] duration-500 ${heightClass} ${p.paperClass} ${p.borderClass}`}
      >
        {/* Top drop shadow simulating being tucked under the heavy snow-globe pedestal */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-3 bg-gradient-to-b from-black/28 to-transparent"
        />

        {/* Subtle golden/silver foil ticket corner glint at stage >= 2 */}
        {revealStage >= 2 && (
          <span
            aria-hidden="true"
            className={`pointer-events-none absolute -bottom-1 left-6 h-2.5 w-16 rotate-[1.8deg] rounded-sm bg-gradient-to-r opacity-80 shadow-xs ${p.foilEdgeClass}`}
          />
        )}

        {/* Small tactile silk ribbon pull-tab on right edge */}
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute -right-2.5 bottom-3 h-3 w-4 rounded-r-full shadow-sm ${p.ribbonClass}`}
        />

        {revealStage >= 1 && (
          <span
            className={`relative z-10 font-serif-cn text-[11.5px] font-medium tracking-wide ${
              canPull ? p.inkClass : `${p.subInkClass} opacity-80`
            }`}
          >
            {mode === 'studio' ? studioLabel : unboxLabel}
          </span>
        )}
      </motion.button>
    </div>
  );
};
