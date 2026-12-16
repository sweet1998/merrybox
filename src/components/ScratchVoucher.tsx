import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { Check, ChevronRight, Gift, Loader2, Sparkles } from 'lucide-react';
import type { AtmosphereId, CardReceipt, VoucherState } from '../types/studio';
import { fireVoucherRevealConfetti } from '../utils/celebrationVfx';
import { playScratchSparkleSound, playVoucherWinSound } from '../utils/musicBox';

const QUICK_REACTIONS = ['已截图为证', '哈哈哈记账了', '太暖啦谢谢你'] as const;

function formatShortTime(ts: number): string {
  const d = new Date(ts);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(d.getMonth() + 1)}/${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

interface ScratchVoucherProps {
  voucher: VoucherState;
  compact?: boolean;
  atmosphere?: AtmosphereId;
  initialReceipt?: CardReceipt | null;
  canClaim?: boolean;
  onClaimReceipt?: (reaction: string, replyNote: string) => Promise<CardReceipt | null>;
}

export const ScratchVoucher: React.FC<ScratchVoucherProps> = ({
  voucher,
  compact = false,
  atmosphere = 'cafe',
  initialReceipt = null,
  canClaim = false,
  onClaimReceipt,
}) => {
  const trackRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<{ active: boolean; startX: number; moved: boolean }>({
    active: false,
    startX: 0,
    moved: false,
  });
  const prevRevealedRef = useRef(false);
  const alreadyClaimed = Boolean(initialReceipt?.voucherClaimedAt);
  const [revealed, setRevealed] = useState(alreadyClaimed);
  const [peelRatio, setPeelRatio] = useState(alreadyClaimed ? 1 : 0);
  const [claimedReceipt, setClaimedReceipt] = useState<CardReceipt | null>(initialReceipt);
  const [selectedReaction, setSelectedReaction] = useState<string>(QUICK_REACTIONS[0]);
  const [replyNote, setReplyNote] = useState('');
  const [submittingClaim, setSubmittingClaim] = useState(false);

  useEffect(() => {
    setClaimedReceipt(initialReceipt);
    if (initialReceipt?.voucherClaimedAt) {
      prevRevealedRef.current = true;
      setRevealed(true);
      setPeelRatio(1);
    }
  }, [initialReceipt]);

  useEffect(() => {
    if (initialReceipt?.voucherClaimedAt) return;
    setRevealed(false);
    setPeelRatio(0);
    prevRevealedRef.current = false;
  }, [voucher.title, voucher.detail, voucher.enabled, initialReceipt?.voucherClaimedAt]);

  useEffect(() => {
    if (revealed && !prevRevealedRef.current) {
      prevRevealedRef.current = true;
      playVoucherWinSound();
      fireVoucherRevealConfetti(atmosphere);
    } else if (!revealed) {
      prevRevealedRef.current = false;
    }
  }, [revealed, atmosphere]);

  const handleStripPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (revealed) return;
    e.stopPropagation();
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore synthetic pointer events without active pointer capture
    }
    dragRef.current = { active: true, startX: e.clientX, moved: false };
    playScratchSparkleSound();
  };

  const handleStripPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current.active || revealed) return;
    const dx = e.clientX - dragRef.current.startX;
    if (Math.abs(dx) > 6) {
      dragRef.current.moved = true;
    }
    const trackW = trackRef.current?.getBoundingClientRect().width ?? 280;
    const ratio = Math.max(0, Math.min(1, dx / Math.max(100, trackW * 0.55)));
    setPeelRatio(ratio);
    if (ratio >= 0.45) {
      dragRef.current.active = false;
      setPeelRatio(1);
      setRevealed(true);
    }
  };

  const handleStripPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current.active) return;
    const dx = Math.abs(e.clientX - dragRef.current.startX);
    dragRef.current.active = false;
    if (!revealed && dx < 10) {
      setPeelRatio(1);
      setRevealed(true);
    } else if (!revealed) {
      setPeelRatio(0);
    }
  };

  const handleStripClick = (e: React.MouseEvent<HTMLDivElement>) => {
    e.stopPropagation();
    if (revealed || dragRef.current.moved) return;
    setPeelRatio(1);
    setRevealed(true);
  };

  const handleClaimSubmit = async () => {
    if (!onClaimReceipt || submittingClaim) return;
    setSubmittingClaim(true);
    try {
      const updated = await onClaimReceipt(selectedReaction, replyNote.trim());
      if (updated) {
        setClaimedReceipt(updated);
      } else {
        setClaimedReceipt({
          openedAt: claimedReceipt?.openedAt ?? Date.now(),
          openCount: Math.max(1, claimedReceipt?.openCount ?? 1),
          voucherClaimedAt: Date.now(),
          reaction: selectedReaction,
          replyNote: replyNote.trim(),
        });
      }
    } finally {
      setSubmittingClaim(false);
    }
  };

  if (!voucher.enabled) return null;

  return (
    <div
      onClick={(e) => e.stopPropagation()}
      className={`relative overflow-hidden rounded-2xl border border-dashed border-[#A8242C]/50 bg-[#FFFBF2] ${
        compact ? 'p-2.5' : 'p-3'
      } shadow-inner`}
    >
      <div className="mb-1 flex items-center justify-between gap-1">
        <span className="inline-flex items-center gap-1 truncate text-xs font-bold text-[#A8242C]">
          <Gift className="h-3.5 w-3.5 shrink-0" />
          <span className="truncate">{voucher.title || '圣诞心意兑换券'}</span>
        </span>
        {!revealed ? (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setPeelRatio(1);
              setRevealed(true);
            }}
            className="shrink-0 cursor-pointer text-[11px] font-medium text-[#8C6A36] underline-offset-2 hover:underline"
          >
            轻点揭晓
          </button>
        ) : (
          <span className="inline-flex shrink-0 items-center gap-0.5 text-[11px] font-semibold text-[#1D5E44]">
            <Sparkles className="h-2.5 w-2.5" />
            已揭晓
          </span>
        )}
      </div>

      <div
        ref={trackRef}
        className={`relative overflow-hidden rounded-lg border border-[#D4AF6A]/55 bg-[#FAF2E1] ${
          compact ? 'h-[64px]' : 'h-[80px]'
        }`}
      >
        {/* Revealed Gift Promise */}
        <motion.div
          animate={revealed ? { scale: [0.92, 1.04, 1], opacity: 1 } : { scale: 1, opacity: 1 }}
          transition={{ type: 'spring', stiffness: 360, damping: 24 }}
          className="flex h-full items-center justify-center px-3 text-center"
        >
          <p
            className={`font-serif-cn text-balance font-semibold leading-tight text-[#5C1318] ${
              compact ? 'text-[13px]' : 'text-[14px]'
            }`}
          >
            {voucher.detail || '凭本券随时兑换一次冬日惊喜陪伴'}
          </p>
        </motion.div>

        {/* Gold-Foil Pull-Tab Tear-Seal Strip */}
        <motion.div
          role="button"
          tabIndex={revealed ? -1 : 0}
          aria-label="轻拉或轻点撕开金箔彩蛋"
          onKeyDown={(e) => {
            if (!revealed && (e.key === 'Enter' || e.key === ' ')) {
              e.preventDefault();
              setPeelRatio(1);
              setRevealed(true);
            }
          }}
          onClick={handleStripClick}
          onPointerDown={handleStripPointerDown}
          onPointerMove={handleStripPointerMove}
          onPointerUp={handleStripPointerUp}
          onPointerCancel={() => {
            dragRef.current.active = false;
            if (!revealed) setPeelRatio(0);
          }}
          initial={false}
          animate={
            revealed
              ? { x: '112%', rotate: 2.5, opacity: 0 }
              : {
                  x: `${Math.round(peelRatio * 55)}%`,
                  rotate: peelRatio * 1.4,
                  opacity: 1,
                }
          }
          transition={
            revealed
              ? { duration: 0.48, ease: [0.22, 1, 0.36, 1] }
              : { duration: dragRef.current.active ? 0.03 : 0.25 }
          }
          style={{
            touchAction: 'none',
            background:
              'linear-gradient(125deg, #F6DDA0 0%, #CFA14F 34%, #FAE8B6 62%, #B88738 100%)',
          }}
          className={`absolute inset-0 flex items-center justify-between px-2.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.55),0_4px_12px_rgba(48,26,4,0.22)] select-none ${
            revealed ? 'pointer-events-none' : 'cursor-grab active:cursor-grabbing'
          }`}
        >
          {/* Perforated serrated tear edge along left */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 left-0 w-1.5 border-r border-dashed border-[#58350C]/35 bg-[#FFF6DE]/30"
          />

          {/* Brushed metallic micro-stripes */}
          <div
            aria-hidden="true"
            style={{
              backgroundImage:
                'repeating-linear-gradient(0deg, rgba(255,250,232,0.2) 0px, rgba(255,250,232,0.2) 1px, transparent 1px, transparent 5px)',
            }}
            className="pointer-events-none absolute inset-0"
          />

          {/* Tactile Pull-Tab Handle */}
          <span className="relative z-10 inline-flex items-center gap-0.5 rounded-md border border-[#58350C]/25 bg-[#FFF7DF]/65 px-2 py-1 text-[10.5px] font-bold text-[#58350C] shadow-sm">
            拉
            <ChevronRight className="h-3 w-3" />
          </span>

          <span className="font-serif-cn relative z-10 text-[12px] font-bold tracking-wide text-[#58350C]">
            ✦ 轻拉或轻点 · 撕开金箔彩蛋 ✦
          </span>

          <span className="w-6" aria-hidden="true" />
        </motion.div>
      </div>

      {revealed && claimedReceipt?.voucherClaimedAt && (
        <div className="mt-2 rounded-xl border border-[#C89B4E]/45 bg-[#FFF6E4] px-2.5 py-1.5 text-left">
          <div className="flex items-center justify-between gap-2 text-[10.5px] font-semibold text-[#8C2D1E]">
            <span className="inline-flex items-center gap-1">
              <Check className="h-3 w-3" />
              已签收
            </span>
            <span className="opacity-80">{formatShortTime(claimedReceipt.voucherClaimedAt)}</span>
          </div>
          {(claimedReceipt.reaction || claimedReceipt.replyNote) && (
            <p className="mt-0.5 truncate text-[10.5px] text-[#5C3A24]">
              {claimedReceipt.reaction}
              {claimedReceipt.reaction && claimedReceipt.replyNote ? ' · ' : ''}
              {claimedReceipt.replyNote}
            </p>
          )}
        </div>
      )}

      {revealed && canClaim && !claimedReceipt?.voucherClaimedAt && (
        <div className="mt-2 space-y-1.5 rounded-xl border border-[#C89B4E]/35 bg-[#FFF7E8] p-2 text-left">
          <div className="flex flex-wrap gap-1">
            {QUICK_REACTIONS.map((item) => {
              const active = selectedReaction === item;
              return (
                <button
                  key={item}
                  type="button"
                  onClick={() => setSelectedReaction(item)}
                  className={`cursor-pointer rounded-full px-2 py-0.5 text-[10px] font-medium transition ${
                    active
                      ? 'bg-[#A8242C] text-[#FFFDF9] shadow-sm'
                      : 'border border-[#D4AF6A]/45 bg-white/80 text-[#6B4A2D] hover:bg-white'
                  }`}
                >
                  {item}
                </button>
              );
            })}
          </div>
          <div className="flex items-center gap-1.5">
            <input
              type="text"
              maxLength={60}
              value={replyNote}
              onChange={(e) => setReplyNote(e.target.value)}
              placeholder="给 TA 留一句悄悄话（选填）"
              className="min-w-0 flex-1 rounded-lg border border-[#D4AF6A]/55 bg-white/90 px-2 py-1 text-[11px] text-[#261C14] placeholder:text-[#9E846C] focus:border-[#A8242C] focus:outline-none"
            />
            <button
              type="button"
              disabled={submittingClaim}
              onClick={() => void handleClaimSubmit()}
              className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-lg bg-gradient-to-r from-[#B82830] to-[#941B22] px-2.5 py-1 text-[10.5px] font-semibold text-[#FFFDF9] shadow-sm transition hover:brightness-110 active:scale-95 disabled:opacity-65"
            >
              {submittingClaim ? (
                <Loader2 className="h-3 w-3 animate-spin" />
              ) : (
                <Check className="h-3 w-3" />
              )}
              <span>收下这张券</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
