import React, { useRef } from 'react';
import { X } from 'lucide-react';
import { getFilterById } from '../data/filters';
import { getStickerById } from '../data/stickers';
import type { FilterId, StickerInstance } from '../types/studio';

interface InteractiveCanvasProps {
  artworkUrl: string;
  filterId: FilterId;
  stickers: StickerInstance[];
  selectedStickerUid?: string | null;
  interactive?: boolean;
  onSelectSticker?: (uid: string | null) => void;
  onMoveSticker?: (uid: string, x: number, y: number) => void;
  onRemoveSticker?: (uid: string) => void;
  className?: string;
}

export const InteractiveCanvas: React.FC<InteractiveCanvasProps> = ({
  artworkUrl,
  filterId,
  stickers,
  selectedStickerUid = null,
  interactive = false,
  onSelectSticker,
  onMoveSticker,
  onRemoveSticker,
  className = '',
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const dragStateRef = useRef<{
    uid: string;
    startClientX: number;
    startClientY: number;
    origX: number;
    origY: number;
  } | null>(null);

  const filterPreset = getFilterById(filterId);

  const handleStickerPointerDown = (
    e: React.PointerEvent<HTMLDivElement>,
    sticker: StickerInstance
  ) => {
    if (!interactive) return;
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    onSelectSticker?.(sticker.uid);
    dragStateRef.current = {
      uid: sticker.uid,
      startClientX: e.clientX,
      startClientY: e.clientY,
      origX: sticker.x,
      origY: sticker.y,
    };
  };

  const handleStickerPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!interactive || !dragStateRef.current || !containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const dxPct = ((e.clientX - dragStateRef.current.startClientX) / rect.width) * 100;
    const dyPct = ((e.clientY - dragStateRef.current.startClientY) / rect.height) * 100;
    const nextX = Math.min(94, Math.max(6, dragStateRef.current.origX + dxPct));
    const nextY = Math.min(94, Math.max(6, dragStateRef.current.origY + dyPct));
    onMoveSticker?.(dragStateRef.current.uid, nextX, nextY);
  };

  const handleStickerPointerUp = () => {
    dragStateRef.current = null;
  };

  return (
    <div
      ref={containerRef}
      onClick={() => {
        if (interactive) onSelectSticker?.(null);
      }}
      className={`relative overflow-hidden select-none bg-[#102920] ${className}`}
    >
      <img
        src={artworkUrl}
        alt="圣诞主视觉"
        draggable={false}
        className="h-full w-full object-cover transition-[filter] duration-200"
        style={{ filter: filterPreset.cssFilter }}
      />

      {filterPreset.overlayColor !== 'rgba(0,0,0,0)' && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            backgroundColor: filterPreset.overlayColor,
            mixBlendMode:
              filterPreset.overlayBlend === 'soft-light'
                ? 'soft-light'
                : filterPreset.overlayBlend === 'multiply'
                  ? 'multiply'
                  : filterPreset.overlayBlend === 'screen'
                    ? 'screen'
                    : 'normal',
          }}
        />
      )}

      {stickers.map((sticker) => {
        const preset = getStickerById(sticker.presetId);
        if (!preset) return null;
        const isSelected = interactive && selectedStickerUid === sticker.uid;
        return (
          <div
            key={sticker.uid}
            onPointerDown={(e) => handleStickerPointerDown(e, sticker)}
            onPointerMove={handleStickerPointerMove}
            onPointerUp={handleStickerPointerUp}
            onPointerCancel={handleStickerPointerUp}
            onClick={(e) => e.stopPropagation()}
            style={{
              left: `${sticker.x}%`,
              top: `${sticker.y}%`,
              width: '24%',
              transform: `translate(-50%, -50%) scale(${sticker.scale}) rotate(${sticker.rotation}deg)`,
              touchAction: interactive ? 'none' : 'auto',
            }}
            className={`absolute flex items-center justify-center ${
              interactive ? 'cursor-grab active:cursor-grabbing' : 'pointer-events-none'
            } ${isSelected ? 'z-20 rounded-xl ring-2 ring-[#E8C98A] ring-offset-2 ring-offset-black/20' : 'z-10'}`}
          >
            <img
              src={preset.dataUrl}
              alt={preset.name}
              draggable={false}
              className="w-full drop-shadow-[0_4px_8px_rgba(0,0,0,0.32)]"
            />
            {isSelected && onRemoveSticker && (
              <button
                type="button"
                aria-label="删除贴纸"
                onClick={(e) => {
                  e.stopPropagation();
                  onRemoveSticker(sticker.uid);
                }}
                className="absolute -right-2 -top-2 flex h-5 w-5 items-center justify-center rounded-full bg-[#A8242C] text-[#FAF5EC] shadow-md ring-1 ring-[#FAF5EC]"
              >
                <X className="h-3 w-3" />
              </button>
            )}
          </div>
        );
      })}
    </div>
  );
};
