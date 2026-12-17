import React, { useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  Bell,
  Camera,
  Check,
  ChevronLeft,
  ChevronRight,
  Crown,
  Gift,
  ImagePlus,
  Loader2,
  PenLine,
  RefreshCw,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import { getFilterById } from '../data/filters';
import { getOccasionPack, pickOccasionBlessing } from '../data/occasions';
import { getStickerById } from '../data/stickers';
import { compressUploadedImage } from '../services/shareCodec';
import type {
  AtmosphereId,
  BlessingState,
  CardReceipt,
  FilterId,
  OccasionId,
  RecipientType,
  StickerInstance,
  VoucherState,
} from '../types/studio';
import { ScratchVoucher } from './ScratchVoucher';

interface FoldableHolidayCardProps {
  isOpen: boolean;
  atmosphere: AtmosphereId;
  occasionId?: OccasionId;
  artworkUrl: string;
  filterId: FilterId;
  stickers?: StickerInstance[];
  toName: string;
  fromName: string;
  blessingText: string;
  voucher: VoucherState;
  mode: 'studio' | 'unbox';
  editable?: boolean;
  blessing?: BlessingState;
  generating?: boolean;
  isCustomPhoto?: boolean;
  initialReceipt?: CardReceipt | null;
  canClaim?: boolean;
  onClaimReceipt?: (reaction: string, replyNote: string) => Promise<CardReceipt | null>;
  onOpenCard: (clientX?: number, clientY?: number) => void;
  onSwipePreset?: (dir: -1 | 1) => void;
  onRequestEdit?: () => void;
  onFinishEdit?: () => void;
  onBlessingChange?: (patch: Partial<BlessingState>) => void;
  onVoucherChange?: (patch: Partial<VoucherState>) => void;
  onGenerateAI?: () => void;
  onOpenVisualEditor?: () => void;
  onStepPreset?: (dir: -1 | 1) => void;
  onQuickUploadPhoto?: (dataUrl: string) => void;
  onRestorePresetArtwork?: () => void;
}

const RECIPIENT_TABS: Array<{ id: RecipientType; label: string }> = [
  { id: 'lover', label: '致恋人' },
  { id: 'friend', label: '致挚友' },
  { id: 'family', label: '致家人' },
];

const CARD_THEME: Record<
  AtmosphereId,
  {
    coverBg: string;
    coverRing: string;
    coverGold: string;
    coverSheen: string;
    stackBg: string;
    paperBg: string;
    paperBorder: string;
    matBorder: string;
    salutationClass: string;
    bodyClass: string;
    mutedClass: string;
    postmarkClass: string;
    candleGlow: string;
  }
> = {
  aurora: {
    coverBg: 'bg-[#0E1E34]',
    coverRing: 'ring-[#9AC8FF]/45',
    coverGold: 'border-[#B8D7FA]/45',
    coverSheen: 'from-[#A8D5FF]/20 via-transparent to-black/35',
    stackBg: 'bg-[#DCE8F6]',
    paperBg: 'bg-gradient-to-b from-[#F8FBFF] via-[#F2F7FD] to-[#EAF2FB]',
    paperBorder: 'border-[#7CA3D1]/45',
    matBorder: 'border-[#D2E4F8]/85',
    salutationClass: 'text-[#1E3F6B]',
    bodyClass: 'text-[#1A293D]',
    mutedClass: 'text-[#4B6F99]',
    postmarkClass: 'border-[#33669E]/55 bg-[#F4F8FD]/92 text-[#275182]',
    candleGlow: 'rgba(182, 214, 255, 0.34)',
  },
  cafe: {
    coverBg: 'bg-[#462614]',
    coverRing: 'ring-[#DFB97A]/55',
    coverGold: 'border-[#E6C485]/50',
    coverSheen: 'from-[#FFE5B0]/24 via-transparent to-black/30',
    stackBg: 'bg-[#F5EAD7]',
    paperBg: 'bg-gradient-to-b from-[#FEF9F0] via-[#FAF3E6] to-[#F4E9D6]',
    paperBorder: 'border-[#C89B4E]/45',
    matBorder: 'border-[#E7CBA0]/85',
    salutationClass: 'text-[#8C3325]',
    bodyClass: 'text-[#261C14]',
    mutedClass: 'text-[#7C5A38]',
    postmarkClass: 'border-[#9E3929]/55 bg-[#FCF7EE]/92 text-[#8C2D1E]',
    candleGlow: 'rgba(255, 206, 128, 0.42)',
  },
  market: {
    coverBg: 'bg-[#132E23]',
    coverRing: 'ring-[#D4B06A]/50',
    coverGold: 'border-[#E4C27D]/50',
    coverSheen: 'from-[#FFE2A6]/22 via-transparent to-black/35',
    stackBg: 'bg-[#EFE6D4]',
    paperBg: 'bg-gradient-to-b from-[#FBF6EB] via-[#F6EEDF] to-[#EEE2CC]',
    paperBorder: 'border-[#BA9046]/48',
    matBorder: 'border-[#E1C68E]/85',
    salutationClass: 'text-[#7E2B25]',
    bodyClass: 'text-[#221E19]',
    mutedClass: 'text-[#6D5538]',
    postmarkClass: 'border-[#8C332B]/55 bg-[#F9F3E6]/92 text-[#7E2B25]',
    candleGlow: 'rgba(255, 212, 135, 0.36)',
  },
  velvet: {
    coverBg: 'bg-[#3B0D14]',
    coverRing: 'ring-[#DFAF68]/52',
    coverGold: 'border-[#EAC17B]/50',
    coverSheen: 'from-[#FFD99C]/22 via-transparent to-black/40',
    stackBg: 'bg-[#F2E3CE]',
    paperBg: 'bg-gradient-to-b from-[#FDF8EE] via-[#F9F0E1] to-[#F2E5CF]',
    paperBorder: 'border-[#D4AA5E]/50',
    matBorder: 'border-[#E6C78D]/85',
    salutationClass: 'text-[#8C1D24]',
    bodyClass: 'text-[#231616]',
    mutedClass: 'text-[#7C4D3B]',
    postmarkClass: 'border-[#96232B]/55 bg-[#FCF7EC]/92 text-[#8C1D24]',
    candleGlow: 'rgba(255, 198, 130, 0.38)',
  },
  newyear: {
    coverBg: 'bg-[#4E090D]',
    coverRing: 'ring-[#F2C76E]/60',
    coverGold: 'border-[#F5CF7B]/58',
    coverSheen: 'from-[#FFE4A0]/26 via-transparent to-black/38',
    stackBg: 'bg-[#F8E7C8]',
    paperBg: 'bg-gradient-to-b from-[#FFFDF6] via-[#FDF6E7] to-[#F7EAD1]',
    paperBorder: 'border-[#D49E48]/52',
    matBorder: 'border-[#EBC375]/90',
    salutationClass: 'text-[#A61C1B]',
    bodyClass: 'text-[#2B1512]',
    mutedClass: 'text-[#8C5B32]',
    postmarkClass: 'border-[#B8201E]/60 bg-[#FFF9EC]/95 text-[#A61C1B]',
    candleGlow: 'rgba(255, 196, 98, 0.44)',
  },
  birthday: {
    coverBg: 'bg-[#6F2D43]',
    coverRing: 'ring-[#F2A7BA]/60',
    coverGold: 'border-[#F8D0DC]/60',
    coverSheen: 'from-[#FFF3E2]/28 via-transparent to-[#4A1728]/30',
    stackBg: 'bg-[#FBEAEF]',
    paperBg: 'bg-gradient-to-b from-[#FFFCFA] via-[#FFF6F7] to-[#FCEEF1]',
    paperBorder: 'border-[#E095A8]/48',
    matBorder: 'border-[#F5C5D2]/90',
    salutationClass: 'text-[#B43354]',
    bodyClass: 'text-[#3A1E28]',
    mutedClass: 'text-[#8C5A68]',
    postmarkClass: 'border-[#C94B6B]/55 bg-[#FFF9FA]/95 text-[#B43354]',
    candleGlow: 'rgba(255, 198, 210, 0.46)',
  },
};

const WINDOW_FLAKES = [
  { left: '12%', delay: '0s', dur: '3.9s', size: 3.5 },
  { left: '28%', delay: '0.8s', dur: '4.4s', size: 3 },
  { left: '46%', delay: '0.3s', dur: '3.6s', size: 4 },
  { left: '64%', delay: '1.4s', dur: '4.1s', size: 3 },
  { left: '80%', delay: '0.6s', dur: '3.7s', size: 3.5 },
  { left: '91%', delay: '1.9s', dur: '4.3s', size: 2.5 },
];

const UPPER_HEIGHT = 272;
const CREASE_TOP = UPPER_HEIGHT;
const CARD_WIDTH = 340;
const UNFOLD_TRANSITION = { duration: 1.18, ease: [0.22, 0.08, 0.2, 1] as const };

export const FoldableHolidayCard: React.FC<FoldableHolidayCardProps> = ({
  isOpen,
  atmosphere,
  occasionId = 'christmas',
  artworkUrl,
  filterId,
  stickers = [],
  toName,
  fromName,
  blessingText,
  voucher,
  mode,
  editable = false,
  blessing,
  generating = false,
  isCustomPhoto = false,
  initialReceipt = null,
  canClaim = false,
  onClaimReceipt,
  onOpenCard,
  onSwipePreset,
  onRequestEdit,
  onFinishEdit,
  onBlessingChange,
  onVoucherChange,
  onGenerateAI,
  onOpenVisualEditor,
  onStepPreset,
  onQuickUploadPhoto,
  onRestorePresetArtwork,
}) => {
  const theme = CARD_THEME[atmosphere];
  const pack = getOccasionPack(occasionId);
  const cssFilter = getFilterById(filterId).cssFilter;

  const cleanTo = toName.trim() || 'Friend';
  const coverTo = toName.trim() || 'Someone Special';
  const cleanFrom = fromName.trim();

  const [tilt, setTilt] = useState({ rx: 0, ry: 0, gx: 50, gy: 35 });
  const [previewScratch, setPreviewScratch] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const quickPhotoInputRef = useRef<HTMLInputElement>(null);
  const coverDragRef = useRef<{ active: boolean; x: number; y: number; time: number }>({
    active: false,
    x: 0,
    y: 0,
    time: 0,
  });

  const canEdit = Boolean(isOpen && editable && blessing && onBlessingChange);
  const hasReceiptArea =
    mode === 'unbox' && voucher.enabled && (canClaim || Boolean(initialReceipt?.voucherClaimedAt));
  const lowerHeight = voucher.enabled
    ? canEdit
      ? 374
      : hasReceiptArea
        ? 442
        : 324
    : canEdit
      ? 280
      : 244;
  const openTotalHeight = UPPER_HEIGHT + lowerHeight;
  const closedOffsetY = mode === 'studio' ? -130 : -114;

  const handleQuickPhotoFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !onQuickUploadPhoto) return;
    setUploadingPhoto(true);
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        if (typeof reader.result === 'string') {
          const compressed = await compressUploadedImage(reader.result);
          onQuickUploadPhoto(compressed);
        }
      } finally {
        setUploadingPhoto(false);
      }
    };
    reader.onerror = () => setUploadingPhoto(false);
    reader.readAsDataURL(file);
  };

  const handleStagePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (isOpen) return;
    const target = e.target as HTMLElement | null;
    if (target?.closest('input, textarea, canvas, button')) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / Math.max(1, rect.width);
    const ny = (e.clientY - rect.top) / Math.max(1, rect.height);
    setTilt({
      rx: -(ny - 0.5) * 8.5,
      ry: (nx - 0.5) * 10.5,
      gx: Math.round(nx * 100),
      gy: Math.round(ny * 100),
    });
  };

  const resetTilt = () => setTilt({ rx: 0, ry: 0, gx: 50, gy: 35 });

  const handleCoverPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (isOpen) return;
    if ((e.target as HTMLElement | null)?.closest('button, input, label')) return;
    coverDragRef.current = {
      active: true,
      x: e.clientX,
      y: e.clientY,
      time: performance.now(),
    };
  };

  const handleCoverPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (isOpen) return;
    if ((e.target as HTMLElement | null)?.closest('button, input, label')) {
      coverDragRef.current.active = false;
      return;
    }
    if (!coverDragRef.current.active) return;
    const dx = e.clientX - coverDragRef.current.x;
    const dy = e.clientY - coverDragRef.current.y;
    const dt = performance.now() - coverDragRef.current.time;
    coverDragRef.current.active = false;
    resetTilt();

    if (
      mode === 'studio' &&
      onSwipePreset &&
      Math.abs(dx) >= 56 &&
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

  const cycleVoucherPreset = () => {
    if (!onVoucherChange) return;
    const list = pack.voucherPresets;
    const idx = list.findIndex((p) => p.title === voucher.title);
    const next = list[(idx + 1 + list.length) % list.length];
    onVoucherChange({ enabled: true, title: next.title, detail: next.detail });
  };

  const renderQuickUploadPills = () => (
    <>
      <button
        type="button"
        disabled={uploadingPhoto}
        onClick={(e) => {
          e.stopPropagation();
          quickPhotoInputRef.current?.click();
        }}
        className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-white/35 bg-black/52 px-2.5 py-1 text-[10.5px] font-medium text-[#FFF7E6] shadow-md backdrop-blur-md transition hover:bg-black/68 active:scale-95 disabled:opacity-65"
      >
        {uploadingPhoto ? (
          <Loader2 className="h-3 w-3 animate-spin" />
        ) : (
          <Camera className="h-3 w-3" />
        )}
        <span>{uploadingPhoto ? '处理中…' : isCustomPhoto ? '换照片' : '传合照'}</span>
      </button>
      {isCustomPhoto && onRestorePresetArtwork && (
        <button
          type="button"
          aria-label="恢复默认插画"
          title="恢复默认插画"
          onClick={(e) => {
            e.stopPropagation();
            onRestorePresetArtwork();
          }}
          className="inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-full border border-white/30 bg-black/52 text-[#FFF7E6] shadow-md backdrop-blur-md transition hover:bg-black/68 active:scale-95"
        >
          <RotateCcw className="h-3 w-3" />
        </button>
      )}
    </>
  );

  return (
    <div className="flex w-full flex-col items-center gap-3">
      {mode === 'studio' && onQuickUploadPhoto && (
        <input
          ref={quickPhotoInputRef}
          type="file"
          accept="image/*"
          onChange={handleQuickPhotoFileChange}
          className="hidden"
        />
      )}
      {/* Steady height stage wrapper so opening/closing runs on pure GPU transform with zero reflow */}
      <div
        onPointerMove={handleStagePointerMove}
        onPointerLeave={resetTilt}
        style={{ height: openTotalHeight + 12 }}
        className="relative flex w-full items-start justify-center"
      >
        {/* Warm Candlelight Glow Aura behind Open Top-Fold Card */}
        <motion.div
          aria-hidden="true"
          initial={false}
          animate={{
            opacity: isOpen ? 0.94 : 0.25,
            scale: isOpen ? 1.06 : 0.85,
          }}
          transition={{ duration: 1.3, ease: 'easeOut' }}
          style={{
            background: `radial-gradient(ellipse at center, ${theme.candleGlow} 0%, rgba(0,0,0,0) 72%)`,
          }}
          className="pointer-events-none absolute inset-x-0 top-1/2 h-[380px] -translate-y-1/2 blur-2xl"
        />

        {/* Rigid Same-Width Top-Fold 3D Physical Card Assembly (with smooth arrival entrance in studio) */}
        <motion.div
          initial={mode === 'studio' ? { opacity: 0, y: 20, scale: 0.94 } : false}
          animate={{
            opacity: 1,
            scale: 1,
            y: isOpen ? 4 : closedOffsetY,
          }}
          transition={
            mode === 'studio' && !isOpen
              ? { duration: 0.72, ease: [0.22, 1, 0.36, 1] }
              : UNFOLD_TRANSITION
          }
          style={{
            width: CARD_WIDTH,
            height: openTotalHeight,
            perspective: 1450,
            transformOrigin: 'center center',
          }}
          className="relative shrink-0 will-change-transform"
        >
          <motion.div
            animate={isOpen ? { rotateX: 0, rotateY: 0 } : { rotateX: tilt.rx, rotateY: tilt.ry }}
            transition={{ type: 'spring', stiffness: 220, damping: 24 }}
            style={{ transformStyle: 'preserve-3d' }}
            className="relative h-full w-full"
          >
            {/* ================================================================= */}
            {/* STATIONARY LOWER PAGE (Plan A: Clean Warm Cotton Paper + Voucher) */}
            {/* ================================================================= */}
            <motion.div
              initial={false}
              animate={{
                opacity: isOpen ? 1 : 0,
              }}
              transition={{
                opacity: { duration: 0.36, delay: isOpen ? 0.14 : 0, ease: 'easeOut' },
              }}
              style={{
                top: CREASE_TOP,
                height: lowerHeight,
              }}
              className={`absolute inset-x-0 z-10 ${
                isOpen ? 'pointer-events-auto' : 'pointer-events-none'
              }`}
            >
              {/* Stepped Stacked Paper Thickness on Bottom Edge */}
              <div
                aria-hidden="true"
                className={`pointer-events-none absolute inset-x-2 -bottom-1.5 top-2 rounded-b-[20px] opacity-85 shadow-md ${theme.stackBg}`}
              />
              <div
                aria-hidden="true"
                className={`pointer-events-none absolute inset-x-1 -bottom-0.5 top-1 rounded-b-[20px] opacity-95 shadow-sm ${theme.stackBg}`}
              />

              <div
                className={`cotton-paper relative flex h-full w-full flex-col justify-between overflow-hidden rounded-b-[20px] rounded-t-[4px] border px-4 pb-3.5 pt-3.5 shadow-[0_22px_48px_rgba(4,8,18,0.48)] ${theme.paperBg} ${theme.paperBorder}`}
              >
                {/* Soft Top Horizontal Center-Crease Gutter Shadow */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 top-0 z-20 h-4 bg-gradient-to-b from-black/20 via-black/6 to-transparent"
                />

                {/* Subtle Warm Corner Candlelight Tint (keeps text crystal-clear) */}
                <div
                  aria-hidden="true"
                  style={{
                    background:
                      'radial-gradient(circle at 88% 12%, rgba(255,222,168,0.22) 0%, rgba(255,255,255,0) 52%)',
                  }}
                  className="pointer-events-none absolute inset-0 z-0"
                />

                {/* Sweeping Cover Shadow lifting upward across Lower Page */}
                <motion.div
                  aria-hidden="true"
                  initial={false}
                  animate={{
                    opacity: isOpen ? 0 : 0.65,
                    y: isOpen ? '-100%' : '0%',
                  }}
                  transition={{
                    duration: 1.05,
                    delay: isOpen ? 0.08 : 0,
                    ease: [0.22, 0.08, 0.2, 1],
                  }}
                  className="pointer-events-none absolute inset-0 z-30 bg-gradient-to-b from-black/60 via-black/30 to-transparent"
                />

                {/* Clean Blessing Letter Area (Direct In-Place Display & Editing) */}
                <div className="relative z-10 flex min-h-0 flex-1 flex-col pt-0.5">
                  <div className="flex items-baseline justify-between gap-2">
                    {canEdit && blessing && onBlessingChange ? (
                      <div className="flex min-w-0 flex-1 items-baseline gap-1">
                        <span
                          className={`font-display shrink-0 text-[19px] font-bold italic ${theme.salutationClass}`}
                        >
                          Dear
                        </span>
                        <input
                          type="text"
                          maxLength={14}
                          aria-label="TA 的名字"
                          value={blessing.toName}
                          onChange={(e) => onBlessingChange({ toName: e.target.value })}
                          placeholder="TA 的名字"
                          className={`font-display min-w-0 flex-1 border-b border-dashed bg-transparent pb-0.5 text-[18px] font-bold italic focus:border-solid focus:outline-none ${theme.paperBorder} ${theme.salutationClass}`}
                        />
                        <span
                          className={`font-display shrink-0 text-[19px] font-bold italic ${theme.salutationClass}`}
                        >
                          ,
                        </span>
                      </div>
                    ) : (
                      <h2
                        className={`font-display truncate text-[19px] font-bold italic ${theme.salutationClass}`}
                      >
                        Dear {cleanTo},
                      </h2>
                    )}

                    <div className="flex shrink-0 items-center gap-2">
                      {!canEdit && onRequestEdit && (
                        <button
                          type="button"
                          onClick={onRequestEdit}
                          className={`inline-flex cursor-pointer items-center gap-0.5 text-[11px] opacity-75 transition hover:opacity-100 ${theme.mutedClass}`}
                        >
                          <PenLine className="h-3 w-3" />
                          <span>改字</span>
                        </button>
                      )}
                      <span
                        className={`rounded-full border px-2 py-0.5 text-[10px] font-medium tracking-wider ${theme.paperBorder} ${theme.mutedClass}`}
                      >
                        {pack.dateBadge}
                      </span>
                    </div>
                  </div>

                  <div className={`my-1.5 h-px w-full border-t opacity-75 ${theme.paperBorder}`} />

                  {/* Ultra-Slim Stationery Helper Bar (ONLY when editing directly on card) */}
                  {canEdit && blessing && onBlessingChange && (
                    <div className="mb-1.5 flex items-center justify-between gap-1.5">
                      <div className="flex items-center gap-2">
                        {RECIPIENT_TABS.map((tab) => {
                          const active = blessing.recipientType === tab.id;
                          return (
                            <button
                              key={tab.id}
                              type="button"
                              onClick={() => {
                                const nextText = pickOccasionBlessing(
                                  occasionId,
                                  tab.id,
                                  blessing.tone,
                                  blessing.toName,
                                );
                                onBlessingChange({
                                  recipientType: tab.id,
                                  text: nextText,
                                  source: 'curated',
                                });
                              }}
                              className={`cursor-pointer border-b pb-0.5 text-[11px] transition ${
                                active
                                  ? `border-current font-semibold ${theme.salutationClass}`
                                  : `border-transparent opacity-60 hover:opacity-100 ${theme.mutedClass}`
                              }`}
                            >
                              {tab.label}
                            </button>
                          );
                        })}
                      </div>

                      <div className="flex items-center gap-2">
                        {onGenerateAI && (
                          <button
                            type="button"
                            disabled={generating}
                            onClick={onGenerateAI}
                            className={`inline-flex cursor-pointer items-center gap-1 text-[11px] font-medium disabled:opacity-50 ${theme.salutationClass}`}
                          >
                            {generating ? (
                              <Loader2 className="h-3 w-3 animate-spin" />
                            ) : (
                              <Sparkles className="h-3 w-3" />
                            )}
                            <span>{generating ? '写信中…' : 'AI 换一句'}</span>
                          </button>
                        )}
                        {onFinishEdit && (
                          <button
                            type="button"
                            onClick={onFinishEdit}
                            className={`inline-flex cursor-pointer items-center gap-0.5 rounded-full border px-2 py-0.5 text-[10.5px] font-semibold ${theme.paperBorder} ${theme.salutationClass}`}
                          >
                            <Check className="h-3 w-3" />
                            <span>完成</span>
                          </button>
                        )}
                      </div>
                    </div>
                  )}

                  {canEdit && blessing && onBlessingChange ? (
                    <textarea
                      rows={3}
                      maxLength={110}
                      aria-label="圣诞祝福正文"
                      value={blessing.text}
                      onChange={(e) => onBlessingChange({ text: e.target.value, source: 'custom' })}
                      placeholder="写下这一季最想对 TA 说的一句话…"
                      className={`font-serif-cn min-h-0 flex-1 w-full resize-none rounded-xl border border-dashed bg-white/35 px-2.5 py-1.5 text-[14px] leading-[1.75] tracking-wide focus:border-solid focus:bg-white/60 focus:outline-none ${theme.paperBorder} ${theme.bodyClass}`}
                    />
                  ) : (
                    <div
                      onClick={onRequestEdit}
                      className={`min-h-0 flex-1 overflow-y-auto pr-1 ${
                        onRequestEdit ? 'cursor-pointer' : ''
                      }`}
                    >
                      <p
                        className={`font-serif-cn whitespace-pre-wrap text-[14.5px] leading-[1.85] tracking-wide underline decoration-1 underline-offset-[8px] ${theme.bodyClass}`}
                        style={{ textDecorationColor: 'rgba(128,142,164,0.2)' }}
                      >
                        {blessingText}
                      </p>
                    </div>
                  )}

                  {canEdit && blessing && onBlessingChange ? (
                    <div className="mt-1.5 flex items-baseline justify-end gap-1">
                      <span
                        className={`font-display text-[14px] font-semibold italic ${theme.salutationClass}`}
                      >
                        —
                      </span>
                      <input
                        type="text"
                        maxLength={14}
                        aria-label="你的署名"
                        value={blessing.fromName}
                        onChange={(e) => onBlessingChange({ fromName: e.target.value })}
                        placeholder="你的署名"
                        className={`font-display w-28 border-b border-dashed bg-transparent pb-0.5 pr-1.5 text-right text-[14px] font-semibold italic focus:border-solid focus:outline-none ${theme.paperBorder} ${theme.salutationClass}`}
                      />
                    </div>
                  ) : (
                    <p
                      className={`font-display mt-1.5 text-right text-[14px] font-semibold italic ${theme.salutationClass}`}
                    >
                      — {cleanFrom || 'MerryBox'}
                    </p>
                  )}
                </div>

                {/* Inline Gold-Foil Voucher (Interactive Tear-Seal OR Direct In-Place Editing) */}
                {canEdit && onVoucherChange ? (
                  <div className="relative z-10 mt-2">
                    {voucher.enabled ? (
                      previewScratch ? (
                        <div className="space-y-1">
                          <ScratchVoucher voucher={voucher} compact atmosphere={atmosphere} />
                          <div className="flex justify-end">
                            <button
                              type="button"
                              onClick={() => setPreviewScratch(false)}
                              className={`cursor-pointer text-[10.5px] underline underline-offset-4 ${theme.salutationClass}`}
                            >
                              返回编辑
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="rounded-2xl border border-dashed border-[#A8242C]/45 bg-[#FFFBF2]/90 p-2.5 shadow-inner">
                          <div className="mb-1.5 flex items-center justify-between gap-2 text-[11px]">
                            <div className="flex min-w-0 flex-1 items-center gap-1">
                              <Gift className="h-3.5 w-3.5 shrink-0 text-[#A8242C]" />
                              <input
                                type="text"
                                maxLength={16}
                                aria-label="礼物券标题"
                                value={voucher.title}
                                onChange={(e) => onVoucherChange({ title: e.target.value })}
                                placeholder="券标题（如：圣诞夜大餐券）"
                                className="min-w-0 flex-1 border-b border-dashed border-[#A8242C]/35 bg-transparent pb-0.5 text-[11.5px] font-bold text-[#A8242C] focus:border-solid focus:outline-none"
                              />
                            </div>
                            <div className="flex shrink-0 items-center gap-2">
                              <button
                                type="button"
                                onClick={cycleVoucherPreset}
                                className={`inline-flex cursor-pointer items-center gap-0.5 ${theme.mutedClass}`}
                              >
                                <RefreshCw className="h-2.5 w-2.5" />
                                换一款
                              </button>
                              <button
                                type="button"
                                onClick={() => setPreviewScratch(true)}
                                className="cursor-pointer font-medium text-[#A8242C] underline underline-offset-2"
                              >
                                试拆
                              </button>
                              <button
                                type="button"
                                onClick={() => onVoucherChange({ enabled: false })}
                                className={`cursor-pointer opacity-75 ${theme.mutedClass}`}
                              >
                                收起
                              </button>
                            </div>
                          </div>
                          <textarea
                            rows={2}
                            maxLength={34}
                            aria-label="礼物券承诺内容"
                            value={voucher.detail}
                            onChange={(e) => onVoucherChange({ detail: e.target.value })}
                            placeholder="撕开后揭晓的承诺…"
                            className={`w-full resize-none rounded-lg border bg-white/75 px-2.5 py-1.5 text-[11.5px] leading-snug focus:outline-none ${theme.paperBorder} ${theme.bodyClass}`}
                          />
                        </div>
                      )
                    ) : (
                      <div className="flex justify-center pt-1">
                        <button
                          type="button"
                          onClick={() => onVoucherChange({ enabled: true })}
                          className={`cursor-pointer text-[11px] underline underline-offset-4 ${theme.mutedClass}`}
                        >
                          + 夹一张金箔彩蛋券
                        </button>
                      </div>
                    )}
                  </div>
                ) : (
                  voucher.enabled && (
                    <div className="relative z-10 mt-2.5">
                      <ScratchVoucher
                        voucher={voucher}
                        compact
                        atmosphere={atmosphere}
                        initialReceipt={initialReceipt}
                        canClaim={canClaim}
                        onClaimReceipt={onClaimReceipt}
                      />
                    </div>
                  )
                )}
              </div>
            </motion.div>

            {/* Angled Recessed Backing Envelope Layer peeking behind Closed Cover */}
            <motion.div
              aria-hidden="true"
              initial={false}
              animate={{
                opacity: isOpen ? 0 : 0.9,
                rotate: isOpen ? 0 : -3.4,
                y: isOpen ? -8 : 7,
              }}
              transition={{ duration: 0.28, ease: 'easeOut' }}
              style={{
                top: CREASE_TOP,
                height: UPPER_HEIGHT,
              }}
              className={`pointer-events-none absolute -inset-x-1.5 z-[15] rounded-[22px] border shadow-[0_22px_48px_rgba(4,8,18,0.42)] ${theme.stackBg} ${theme.paperBorder}`}
            />

            {/* ================================================================= */}
            {/* HINGED UPPER COVER / PERMANENT UPPER PAGE (rotateX: 0 -> +174deg) */}
            {/* ================================================================= */}
            <motion.div
              role={!isOpen ? 'button' : undefined}
              tabIndex={!isOpen ? 0 : -1}
              aria-label={!isOpen ? `翻开${pack.name}` : undefined}
              onKeyDown={(e) => {
                if (!isOpen && (e.key === 'Enter' || e.key === ' ')) {
                  e.preventDefault();
                  onOpenCard();
                }
              }}
              onPointerDown={handleCoverPointerDown}
              onPointerUp={handleCoverPointerUp}
              onPointerCancel={() => {
                coverDragRef.current.active = false;
              }}
              initial={false}
              animate={{
                rotateX: isOpen ? 174 : 0,
              }}
              transition={UNFOLD_TRANSITION}
              style={{
                top: CREASE_TOP,
                height: UPPER_HEIGHT,
                transformOrigin: 'top center',
                transformStyle: 'preserve-3d',
                touchAction: isOpen ? 'auto' : 'pan-x',
              }}
              className={`absolute inset-x-0 z-20 will-change-transform ${isOpen ? '' : 'cursor-pointer'}`}
            >
              {/* Stepped Folded Cotton Paper Thickness visible under closed front cover */}
              <div
                aria-hidden="true"
                style={{
                  backfaceVisibility: 'hidden',
                  WebkitBackfaceVisibility: 'hidden',
                  transform: 'translateZ(-1px)',
                }}
                className={`pointer-events-none absolute inset-x-2 -bottom-1.5 top-3 rounded-b-[20px] opacity-85 shadow-md ${theme.stackBg}`}
              />
              <div
                aria-hidden="true"
                style={{
                  backfaceVisibility: 'hidden',
                  WebkitBackfaceVisibility: 'hidden',
                  transform: 'translateZ(0px)',
                }}
                className={`pointer-events-none absolute inset-x-1 -bottom-0.5 top-2 rounded-b-[20px] opacity-95 shadow-sm ${theme.stackBg}`}
              />

              {/* FRONT FACE (Closed ~5:4 Top-Fold Cover with Unobstructed Artwork + Tactile Cotton Nameplate) */}
              <div
                style={{
                  backfaceVisibility: 'hidden',
                  WebkitBackfaceVisibility: 'hidden',
                  transform: 'translateZ(1px)',
                }}
                className={`absolute inset-0 flex flex-col overflow-hidden rounded-t-[10px] rounded-b-[20px] shadow-[0_26px_58px_rgba(4,8,18,0.56)] ring-1 select-none ${
                  isOpen ? 'pointer-events-none' : 'pointer-events-auto'
                } ${theme.coverRing} ${theme.coverBg}`}
              >
                {/* Upper Artwork Stage (100% unobstructed illustration) */}
                <div className="relative min-h-0 flex-1 overflow-hidden">
                  <img
                    src={artworkUrl}
                    alt={`${pack.name}封面插画`}
                    draggable={false}
                    style={{ filter: cssFilter }}
                    className="h-full w-full select-none object-cover"
                  />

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
                          transform: `translate(-50%, -50%) scale(${st.scale}) rotate(${st.rotation}deg)`,
                        }}
                        className="pointer-events-none absolute h-12 w-12 select-none object-contain drop-shadow-md"
                      />
                    );
                  })}

                  {/* Authentic top-fold horizontal crease highlight & gold recessed inner frame */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 top-0 h-2.5 bg-gradient-to-b from-white/30 via-black/15 to-transparent"
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 top-[1px] h-px bg-white/30"
                  />
                  <div
                    aria-hidden="true"
                    className={`pointer-events-none absolute inset-2 rounded-[10px] border ${theme.coverGold}`}
                  />
                  <div
                    aria-hidden="true"
                    style={{
                      background: `radial-gradient(circle at ${tilt.gx}% ${tilt.gy}%, rgba(255,248,225,0.22) 0%, rgba(255,255,255,0) 60%)`,
                    }}
                    className="pointer-events-none absolute inset-0"
                  />
                  <div
                    aria-hidden="true"
                    className={`pointer-events-none absolute inset-0 bg-gradient-to-br ${theme.coverSheen}`}
                  />

                  {/* Periodic Gentle Diagonal Gold Foil Shimmer Sweep */}
                  <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
                    <div className="animate-foil-sweep h-full w-1/3 bg-gradient-to-r from-transparent via-white/35 to-transparent" />
                  </div>

                  {/* Top-Left Swaying Metallic Festival Keepsake Charm */}
                  <div
                    aria-hidden="true"
                    className="animate-charm-sway pointer-events-none absolute left-3 top-0 z-10 flex flex-col items-center"
                  >
                    <span
                      className={`h-3.5 w-[2px] ${
                        occasionId === 'newyear'
                          ? 'bg-gradient-to-b from-[#F9DE96] to-[#D62828]'
                          : occasionId === 'birthday'
                            ? 'bg-gradient-to-b from-[#FFE6BA] to-[#E26886]'
                            : 'bg-gradient-to-b from-[#F7DFAA] to-[#B8282E]'
                      }`}
                    />
                    <span
                      className={`flex h-6 w-6 items-center justify-center rounded-full border shadow-md ${
                        occasionId === 'newyear'
                          ? 'border-[#FFE699]/80 bg-gradient-to-br from-[#F9DC8E] to-[#C8862B] text-[#6B0D10]'
                          : occasionId === 'birthday'
                            ? 'border-[#FFF6EC]/85 bg-gradient-to-br from-[#FCE2EB] to-[#E27B96] text-[#FFFDF9]'
                            : 'border-[#FFE8B4]/80 bg-gradient-to-br from-[#B8282E] to-[#7D1218] text-[#FFE8B4]'
                      }`}
                    >
                      {occasionId === 'newyear' ? (
                        <span className="font-serif-cn text-[10px] font-bold leading-none">羊</span>
                      ) : occasionId === 'birthday' ? (
                        <Crown className="h-3 w-3" />
                      ) : (
                        <Bell className="h-3 w-3" />
                      )}
                    </span>
                  </div>

                  <div className="pointer-events-none absolute inset-x-0 top-3 flex justify-center px-3">
                    <span className="rounded-full border border-white/25 bg-black/38 px-3 py-0.5 text-[9px] font-semibold tracking-[0.22em] text-[#FFF4DC] backdrop-blur-md">
                      {pack.coverStamp}
                    </span>
                  </div>

                  {mode === 'studio' && !isOpen && onQuickUploadPhoto && (
                    <div
                      onPointerDown={(e) => e.stopPropagation()}
                      onPointerUp={(e) => e.stopPropagation()}
                      onClick={(e) => e.stopPropagation()}
                      className="pointer-events-auto absolute right-3 top-10 z-20 flex items-center gap-1"
                    >
                      {renderQuickUploadPills()}
                    </div>
                  )}
                </div>

                {/* Tactile Embossed Cotton-Paper Bottom Nameplate Strip (zero occlusion of artwork) */}
                <div
                  className={`cotton-paper relative shrink-0 border-t px-4 py-2 pr-8 ${theme.paperBg} ${theme.paperBorder}`}
                >
                  <div className="flex items-end justify-between gap-2">
                    <div className="min-w-0">
                      <p className={`text-[8px] font-semibold tracking-[0.22em] uppercase opacity-75 ${theme.mutedClass}`}>
                        {pack.coverKeepsake}
                      </p>
                      <p className={`font-display truncate text-[15px] font-bold italic leading-tight ${theme.salutationClass}`}>
                        For {coverTo}
                      </p>
                    </div>
                    <p className={`font-display shrink-0 text-[11px] font-semibold italic opacity-85 ${theme.mutedClass}`}>
                      {cleanFrom ? `— ${cleanFrom}` : pack.dateBadge}
                    </p>
                  </div>

                  {/* Curled Bottom-Right Page Corner hinting upward flip */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute bottom-0 right-0 h-7 w-7 overflow-hidden"
                  >
                    <div
                      className="absolute bottom-0 right-0 h-7 w-7 bg-gradient-to-tl from-black/28 via-black/8 to-transparent"
                      style={{ clipPath: 'polygon(100% 0, 100% 100%, 0 100%)' }}
                    />
                    <div
                      className="absolute bottom-0 right-0 h-6 w-6 animate-pulse bg-gradient-to-br from-[#FFFDF7] via-[#F4E7CF] to-[#DEC599] shadow-[-2px_-2px_6px_rgba(0,0,0,0.22)]"
                      style={{ clipPath: 'polygon(0 100%, 100% 0, 100% 100%)' }}
                    />
                  </div>
                </div>
              </div>

              {/* BACK FACE (Plan A Upper Page: Framed 3D Cut-Paper Snow Window + Postmark) */}
              <div
                style={{
                  transform: 'rotateX(180deg) translateZ(1px)',
                  backfaceVisibility: 'hidden',
                  WebkitBackfaceVisibility: 'hidden',
                }}
                className={`cotton-paper absolute inset-0 flex flex-col justify-between overflow-hidden rounded-t-[20px] rounded-b-[4px] border px-3.5 pb-2.5 pt-3 shadow-[0_18px_42px_rgba(4,8,18,0.42)] ${
                  isOpen ? 'pointer-events-auto' : 'pointer-events-none'
                } ${theme.paperBg} ${theme.paperBorder}`}
              >
                {/* Soft Bottom Horizontal Center-Crease Gutter Shadow */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 bottom-0 z-20 h-4 bg-gradient-to-t from-black/18 via-black/5 to-transparent"
                />

                {/* Recessed 3D Cut-Paper Snow Window Shadowbox */}
                <div
                  className={`relative flex-1 overflow-hidden rounded-[14px] border shadow-inner ${theme.paperBorder}`}
                >
                  <img
                    src={artworkUrl}
                    alt={`贺卡上页${pack.upperTitle}画窗`}
                    draggable={false}
                    style={{
                      filter: cssFilter,
                      transform: `scale(1.08) translate3d(${(-tilt.ry * 0.55).toFixed(1)}px, ${(
                        tilt.rx * 0.55
                      ).toFixed(1)}px, 0)`,
                    }}
                    className="h-full w-full select-none object-cover transition-transform duration-150 ease-out"
                  />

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
                          transform: `translate(-50%, -50%) scale(${st.scale * 0.6}) rotate(${st.rotation}deg)`,
                        }}
                        className="pointer-events-none absolute h-10 w-10 select-none object-contain drop-shadow"
                      />
                    );
                  })}

                  {/* Drifting Micro-Snowflakes inside Upper Snow Window */}
                  {isOpen && (
                    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
                      <style>{`
                        @keyframes merryTopWindowSnow {
                          0% { transform: translateY(-10px) translateX(0px); opacity: 0; }
                          20% { opacity: 0.92; }
                          80% { opacity: 0.85; }
                          100% { transform: translateY(180px) translateX(8px); opacity: 0; }
                        }
                      `}</style>
                      {WINDOW_FLAKES.map((fl, idx) => (
                        <span
                          key={idx}
                          style={{
                            left: fl.left,
                            top: -6,
                            width: fl.size,
                            height: fl.size,
                            animation: `merryTopWindowSnow ${fl.dur} linear ${fl.delay} infinite`,
                          }}
                          className={`absolute rounded-full ${
                            occasionId === 'newyear'
                              ? 'bg-[#FFE596]/95 shadow-[0_0_6px_rgba(255,212,110,0.9)]'
                              : occasionId === 'birthday'
                                ? idx % 2 === 0
                                  ? 'bg-[#FFD6E2]/95 shadow-[0_0_6px_rgba(246,158,184,0.85)]'
                                  : 'bg-[#FFE8A8]/95 shadow-[0_0_6px_rgba(255,222,138,0.85)]'
                                : 'bg-white/90 shadow-[0_0_5px_rgba(255,255,255,0.85)]'
                          }`}
                        />
                      ))}
                    </div>
                  )}

                  {/* Double-Mat 3D Cut-Paper Frame Depth Shadow */}
                  <div
                    aria-hidden="true"
                    className={`pointer-events-none absolute inset-1.5 rounded-[10px] border-2 shadow-[inset_0_8px_20px_rgba(6,12,24,0.42)] ${theme.matBorder}`}
                  />

                  {editable && onStepPreset && (
                    <>
                      <button
                        type="button"
                        aria-label="上一张插画"
                        onClick={() => onStepPreset(-1)}
                        className="absolute left-1.5 top-1/2 flex h-7 w-7 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-black/45 text-white backdrop-blur-md transition active:scale-90"
                      >
                        <ChevronLeft className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        aria-label="下一张插画"
                        onClick={() => onStepPreset(1)}
                        className="absolute right-1.5 top-1/2 flex h-7 w-7 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-black/45 text-white backdrop-blur-md transition active:scale-90"
                      >
                        <ChevronRight className="h-4 w-4" />
                      </button>
                    </>
                  )}

                  {editable && onOpenVisualEditor && (
                    <button
                      type="button"
                      onClick={onOpenVisualEditor}
                      className="absolute left-2.5 top-2.5 z-20 inline-flex cursor-pointer items-center gap-1 rounded-full border border-white/30 bg-black/52 px-2.5 py-1 text-[10px] font-medium text-[#FFF7E6] backdrop-blur-md transition active:scale-95"
                    >
                      <ImagePlus className="h-3 w-3" />
                      <span>选插画</span>
                    </button>
                  )}

                  {mode === 'studio' && isOpen && onQuickUploadPhoto && (
                    <div
                      onPointerDown={(e) => e.stopPropagation()}
                      onPointerUp={(e) => e.stopPropagation()}
                      onClick={(e) => e.stopPropagation()}
                      className="pointer-events-auto absolute right-2.5 top-2.5 z-20 flex items-center gap-1"
                    >
                      {renderQuickUploadPills()}
                    </div>
                  )}
                </div>

                {/* Clean Upper-Page Caption & Vintage Circular Postmark */}
                <div className="relative z-10 mt-2 flex items-center justify-between gap-2 px-1">
                  <div className="min-w-0">
                    <p className={`font-serif-cn truncate text-[12px] font-semibold ${theme.salutationClass}`}>
                      {pack.upperTitle}
                    </p>
                    <p className={`font-display truncate text-[9.5px] italic opacity-75 ${theme.mutedClass}`}>
                      {pack.upperSubtitle}
                    </p>
                  </div>
                  <div
                    className={`flex h-9 w-9 shrink-0 -rotate-10 flex-col items-center justify-center rounded-full border text-center leading-none ${theme.postmarkClass}`}
                  >
                    <span className="text-[6.5px] font-bold tracking-wider">{pack.postmarkTop}</span>
                    <span className="mt-0.5 text-[6px] font-semibold">{pack.postmarkBottom}</span>
                  </div>
                </div>
              </div>
            </motion.div>
          </motion.div>
        </motion.div>
      </div>
    </div>
  );
};
