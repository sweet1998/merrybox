import React, { useState } from 'react';
import { motion } from 'motion/react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Download,
  Gift,
  ImagePlus,
  Loader2,
  PenLine,
  RefreshCw,
  Sparkles,
} from 'lucide-react';
import { ATMOSPHERE_UI } from '../data/atmosphere';
import { pickCuratedBlessing, VOUCHER_PRESETS } from '../data/blessings';
import { getFilterById } from '../data/filters';
import { getStickerById } from '../data/stickers';
import type {
  AtmosphereId,
  BlessingState,
  FilterId,
  RecipientType,
  StickerInstance,
  VoucherState,
} from '../types/studio';
import { ScratchVoucher } from './ScratchVoucher';

interface EditorialLetterViewProps {
  atmosphere: AtmosphereId;
  artworkUrl: string;
  filterId: FilterId;
  stickers?: StickerInstance[];
  toName: string;
  fromName: string;
  blessingText: string;
  voucher: VoucherState;
  editable?: boolean;
  blessing?: BlessingState;
  generating?: boolean;
  isPreviewMode?: boolean;
  exporting?: boolean;
  onRequestEdit?: () => void;
  onFinishEdit?: () => void;
  onBlessingChange?: (patch: Partial<BlessingState>) => void;
  onVoucherChange?: (patch: Partial<VoucherState>) => void;
  onGenerateAI?: () => void;
  onOpenVisualEditor?: () => void;
  onStepPreset?: (dir: -1 | 1) => void;
  onSaveCard?: () => void;
  onReply?: () => void;
}

const RECIPIENT_TABS: Array<{ id: RecipientType; label: string }> = [
  { id: 'lover', label: '致恋人' },
  { id: 'friend', label: '致挚友' },
  { id: 'family', label: '致家人' },
];

const PAPER_STYLES: Record<
  AtmosphereId,
  {
    bgClass: string;
    borderClass: string;
    salutationClass: string;
    bodyClass: string;
    mutedClass: string;
    postmarkClass: string;
    ticketGradient: string;
    ticketTextClass: string;
  }
> = {
  aurora: {
    bgClass: 'bg-gradient-to-b from-[#F4F8FD] via-[#EDF3FB] to-[#E6EFFA]',
    borderClass: 'border-[#7CA3D1]/45',
    salutationClass: 'text-[#1E3F6B]',
    bodyClass: 'text-[#1A293D]',
    mutedClass: 'text-[#4B6F99]',
    postmarkClass: 'border-[#33669E]/55 bg-[#F4F8FD]/85 text-[#275182]',
    ticketGradient: 'from-[#EAF1FA] via-[#C6D8EE] to-[#9FBCE0]',
    ticketTextClass: 'text-[#183256]',
  },
  cafe: {
    bgClass: 'bg-gradient-to-b from-[#FCF7EE] via-[#F9F2E4] to-[#F3E8D6]',
    borderClass: 'border-[#C89B4E]/45',
    salutationClass: 'text-[#8C3325]',
    bodyClass: 'text-[#261C14]',
    mutedClass: 'text-[#7C5A38]',
    postmarkClass: 'border-[#9E3929]/55 bg-[#FCF7EE]/85 text-[#8C2D1E]',
    ticketGradient: 'from-[#F7DFAA] via-[#D8AC58] to-[#BB8834]',
    ticketTextClass: 'text-[#472909]',
  },
  market: {
    bgClass: 'bg-gradient-to-b from-[#F9F3E6] via-[#F4ECDA] to-[#ECE1CA]',
    borderClass: 'border-[#BA9046]/48',
    salutationClass: 'text-[#7E2B25]',
    bodyClass: 'text-[#221E19]',
    mutedClass: 'text-[#6D5538]',
    postmarkClass: 'border-[#8C332B]/55 bg-[#F9F3E6]/85 text-[#7E2B25]',
    ticketGradient: 'from-[#F1D592] via-[#C89844] to-[#AA782B]',
    ticketTextClass: 'text-[#442708]',
  },
  velvet: {
    bgClass: 'bg-gradient-to-b from-[#FCF7EC] via-[#F8EFE0] to-[#F1E4CD]',
    borderClass: 'border-[#D4AA5E]/50',
    salutationClass: 'text-[#8C1D24]',
    bodyClass: 'text-[#231616]',
    mutedClass: 'text-[#7C4D3B]',
    postmarkClass: 'border-[#96232B]/55 bg-[#FCF7EC]/85 text-[#8C1D24]',
    ticketGradient: 'from-[#F6DC9C] via-[#D0A14A] to-[#B4812D]',
    ticketTextClass: 'text-[#492908]',
  },
  newyear: {
    bgClass: 'bg-gradient-to-b from-[#FFFDF6] via-[#FDF5E4] to-[#F7E8CC]',
    borderClass: 'border-[#D49E48]/52',
    salutationClass: 'text-[#A61C1B]',
    bodyClass: 'text-[#2B1512]',
    mutedClass: 'text-[#8C5B32]',
    postmarkClass: 'border-[#B8201E]/60 bg-[#FFF9EC]/90 text-[#A61C1B]',
    ticketGradient: 'from-[#FCE4A2] via-[#DA9F3C] to-[#BE8126]',
    ticketTextClass: 'text-[#4A1809]',
  },
  birthday: {
    bgClass: 'bg-gradient-to-b from-[#FFFCFA] via-[#FFF5F7] to-[#FCECF0]',
    borderClass: 'border-[#E095A8]/48',
    salutationClass: 'text-[#B43354]',
    bodyClass: 'text-[#3A1E28]',
    mutedClass: 'text-[#8C5A68]',
    postmarkClass: 'border-[#C94B6B]/55 bg-[#FFF9FA]/90 text-[#B43354]',
    ticketGradient: 'from-[#FBE4EA] via-[#E8A8BA] to-[#D4849C]',
    ticketTextClass: 'text-[#541D30]',
  },
};

export const EditorialLetterView: React.FC<EditorialLetterViewProps> = ({
  atmosphere,
  artworkUrl,
  filterId,
  stickers = [],
  toName,
  fromName,
  blessingText,
  voucher,
  editable = false,
  blessing,
  generating = false,
  isPreviewMode = false,
  exporting = false,
  onRequestEdit,
  onFinishEdit,
  onBlessingChange,
  onVoucherChange,
  onGenerateAI,
  onOpenVisualEditor,
  onStepPreset,
  onSaveCard,
  onReply,
}) => {
  const ui = ATMOSPHERE_UI[atmosphere];
  const paper = PAPER_STYLES[atmosphere];
  const cleanTo = toName.trim() || 'Friend';
  const cleanFrom = fromName.trim() || 'MerryBox';
  const cssFilter = getFilterById(filterId).cssFilter;
  const [previewScratch, setPreviewScratch] = useState(false);

  const cycleVoucherPreset = () => {
    if (!onVoucherChange) return;
    const idx = VOUCHER_PRESETS.findIndex((p) => p.title === voucher.title);
    const next = VOUCHER_PRESETS[(idx + 1 + VOUCHER_PRESETS.length) % VOUCHER_PRESETS.length];
    onVoucherChange({ enabled: true, title: next.title, detail: next.detail });
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 18, scale: 0.95, rotateY: -12 }}
      animate={{ opacity: 1, y: 0, scale: 1, rotateY: 0 }}
      exit={{ opacity: 0, y: 14, scale: 0.96 }}
      transition={{ type: 'spring', stiffness: 300, damping: 26 }}
      style={{ perspective: 1100 }}
      className="mx-auto flex w-full max-w-[388px] flex-col items-center gap-3 px-1"
    >
      {/* Illustrated Cotton Holiday Greeting Card */}
      <article
        className={`cotton-paper relative w-full overflow-hidden rounded-[26px] border p-3.5 shadow-[0_28px_72px_rgba(6,10,20,0.48)] ${paper.bgClass} ${paper.borderClass}`}
      >
        {/* Subtle engraved inner border frame */}
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-2.5 rounded-[19px] border ${paper.borderClass} opacity-65`}
        />

        <div className="relative z-10 flex flex-col">
          {/* Illustrated Holiday Artwork Frame */}
          <div
            className={`relative aspect-[16/10] w-full overflow-hidden rounded-[16px] border shadow-md ${paper.borderClass}`}
          >
            <img
              src={artworkUrl}
              alt="圣诞立体贺卡插画"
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
                    transform: `translate(-50%, -50%) scale(${st.scale * 0.65}) rotate(${st.rotation}deg)`,
                  }}
                  className="pointer-events-none absolute h-12 w-12 select-none object-contain drop-shadow-md"
                />
              );
            })}

            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-gradient-to-tr from-black/28 via-transparent to-white/15"
            />

            <span className="pointer-events-none absolute bottom-2.5 left-2.5 rounded-full border border-white/25 bg-black/40 px-2.5 py-0.5 text-[9.5px] font-semibold tracking-[0.18em] text-[#FBF2DF] backdrop-blur-sm">
              MERRY CHRISTMAS · 2026
            </span>

            {editable && onStepPreset && (
              <>
                <button
                  type="button"
                  aria-label="上一张圣诞插画"
                  onClick={() => onStepPreset(-1)}
                  className="absolute left-2 top-1/2 flex h-7 w-7 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-black/42 text-white backdrop-blur-md transition hover:bg-black/60 active:scale-90"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  aria-label="下一张圣诞插画"
                  onClick={() => onStepPreset(1)}
                  className="absolute right-2 top-1/2 flex h-7 w-7 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-black/42 text-white backdrop-blur-md transition hover:bg-black/60 active:scale-90"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </>
            )}

            {editable && onOpenVisualEditor && (
              <button
                type="button"
                onClick={onOpenVisualEditor}
                className="absolute right-2.5 top-2.5 inline-flex cursor-pointer items-center gap-1 rounded-full border border-white/30 bg-black/45 px-2.5 py-1 text-[10.5px] font-medium text-[#FFF7E6] backdrop-blur-md transition hover:bg-black/65 active:scale-95"
              >
                <ImagePlus className="h-3 w-3" />
                <span>换图 / 上传合照</span>
              </button>
            )}
          </div>

          {/* Vintage Postmark Seal */}
          <div className="pointer-events-none relative -mt-6 mr-2 flex justify-end">
            <div
              className={`flex h-11 w-11 -rotate-12 flex-col items-center justify-center rounded-full border-2 text-center leading-tight shadow-sm backdrop-blur-xs ${paper.postmarkClass}`}
            >
              <span className="text-[7px] font-bold tracking-wider">NOEL · 26</span>
              <span className="text-[6.5px] font-semibold">DEC 25</span>
            </div>
          </div>

          {/* Salutation Row */}
          <div className="-mt-3 flex items-baseline justify-between gap-2 px-0.5">
            {editable && blessing && onBlessingChange ? (
              <div className="flex min-w-0 flex-1 items-baseline gap-1.5">
                <span className={`font-display text-xl font-bold italic ${paper.salutationClass}`}>
                  Dear
                </span>
                <input
                  type="text"
                  maxLength={14}
                  aria-label="TA 的名字"
                  value={blessing.toName}
                  onChange={(e) => onBlessingChange({ toName: e.target.value })}
                  placeholder="TA 的名字"
                  className={`font-serif-cn min-w-0 max-w-[132px] border-b border-dashed bg-transparent pb-0.5 text-base font-semibold focus:border-solid focus:outline-none ${paper.borderClass} ${paper.salutationClass} placeholder:opacity-45`}
                />
                <span className={`font-display text-xl font-bold italic ${paper.salutationClass}`}>
                  ,
                </span>
              </div>
            ) : (
              <h2 className={`font-display text-xl font-bold italic ${paper.salutationClass}`}>
                Dear {cleanTo},
              </h2>
            )}

            {editable && onFinishEdit && (
              <button
                type="button"
                onClick={onFinishEdit}
                className={`mr-12 inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-full border px-2.5 py-0.5 text-[10.5px] font-semibold transition active:scale-95 ${paper.borderClass} ${paper.salutationClass}`}
              >
                <Check className="h-3 w-3" />
                <span>完成</span>
              </button>
            )}
          </div>

          <div className={`my-2 h-px w-3/4 border-t ${paper.borderClass}`} />

          {/* Relationship Tabs + AI Inspiration (Editable Mode Only) */}
          {editable && blessing && onBlessingChange && (
            <div className="mb-1.5 flex items-center justify-between gap-2 px-0.5">
              <div className="flex items-center gap-3">
                {RECIPIENT_TABS.map((tab) => {
                  const active = blessing.recipientType === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => {
                        const nextText = pickCuratedBlessing(tab.id, blessing.tone, blessing.toName);
                        onBlessingChange({
                          recipientType: tab.id,
                          text: nextText,
                          source: 'curated',
                        });
                      }}
                      className={`cursor-pointer border-b pb-0.5 text-[11.5px] transition ${
                        active
                          ? `border-current font-semibold ${paper.salutationClass}`
                          : `border-transparent opacity-65 hover:opacity-100 ${paper.mutedClass}`
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>

              {onGenerateAI && (
                <button
                  type="button"
                  disabled={generating}
                  onClick={onGenerateAI}
                  className={`inline-flex cursor-pointer items-center gap-1 text-[11.5px] font-medium transition hover:opacity-100 disabled:opacity-50 ${paper.salutationClass}`}
                >
                  {generating ? (
                    <Loader2 className="h-3 w-3 animate-spin" />
                  ) : (
                    <Sparkles className="h-3 w-3" />
                  )}
                  <span>{generating ? '写信中…' : 'AI 换一句'}</span>
                </button>
              )}
            </div>
          )}

          {/* Greeting Card Body (Clean Finished View OR Inline Editable) */}
          {editable && blessing && onBlessingChange ? (
            <textarea
              rows={3}
              maxLength={110}
              aria-label="圣诞祝福正文"
              value={blessing.text}
              onChange={(e) => onBlessingChange({ text: e.target.value, source: 'custom' })}
              placeholder="写下这一季最想对 TA 说的一句话…"
              className={`font-serif-cn w-full resize-none rounded-xl bg-white/40 px-2.5 py-1.5 text-[14px] leading-[1.85] tracking-wide focus:bg-white/60 focus:outline-none ${paper.bodyClass} placeholder:opacity-45`}
            />
          ) : (
            <p
              onClick={onRequestEdit}
              className={`font-serif-cn whitespace-pre-wrap px-0.5 text-[14.5px] leading-[1.9] tracking-wide underline decoration-1 underline-offset-[9px] ${paper.bodyClass} ${
                onRequestEdit ? 'cursor-pointer' : ''
              }`}
              style={{ textDecorationColor: 'rgba(128,142,164,0.22)' }}
            >
              {blessingText}
            </p>
          )}

          {/* Clean Signature Row (Zero fake receipt buttons) */}
          <div className="mt-2.5 flex items-center justify-between px-0.5">
            {!editable && onRequestEdit ? (
              <button
                type="button"
                onClick={onRequestEdit}
                className={`inline-flex cursor-pointer items-center gap-1 text-[11px] opacity-70 transition hover:opacity-100 ${paper.mutedClass}`}
              >
                <PenLine className="h-3 w-3" />
                <span>修改文字</span>
              </button>
            ) : (
              <span className={`text-[10px] tracking-widest uppercase opacity-50 ${paper.mutedClass}`}>
                Winter Keepsake
              </span>
            )}

            {editable && blessing && onBlessingChange ? (
              <div className="flex items-baseline gap-1">
                <span className={`font-display text-base italic ${paper.salutationClass}`}>—</span>
                <input
                  type="text"
                  maxLength={14}
                  aria-label="你的署名"
                  value={blessing.fromName}
                  onChange={(e) => onBlessingChange({ fromName: e.target.value })}
                  placeholder="你的署名"
                  className={`font-serif-cn w-24 border-b border-dashed bg-transparent pb-0.5 text-right text-sm font-semibold italic focus:border-solid focus:outline-none ${paper.borderClass} ${paper.salutationClass} placeholder:opacity-45`}
                />
              </div>
            ) : (
              <p className={`font-display text-base font-semibold italic ${paper.salutationClass}`}>
                — {cleanFrom}
              </p>
            )}
          </div>

          {/* Direct Inline Scratchable Voucher (Finished View) OR Voucher Editor (Edit Mode) */}
          {voucher.enabled ? (
            <div className="mt-3">
              {editable && onVoucherChange ? (
                previewScratch ? (
                  <div className="space-y-1.5">
                    <ScratchVoucher voucher={voucher} compact atmosphere={atmosphere} />
                    <div className="flex justify-end">
                      <button
                        type="button"
                        onClick={() => setPreviewScratch(false)}
                        className={`cursor-pointer text-[11px] underline underline-offset-4 ${paper.salutationClass}`}
                      >
                        返回编辑礼物券
                      </button>
                    </div>
                  </div>
                ) : (
                  <div
                    className={`relative flex w-full -rotate-[0.8deg] items-stretch overflow-hidden rounded-2xl bg-gradient-to-r shadow-[0_10px_22px_rgba(12,18,32,0.2)] ring-1 ring-white/50 ${paper.ticketGradient}`}
                  >
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute -left-2.5 top-1/2 h-5 w-5 -translate-y-1/2 rounded-full bg-black/20"
                    />
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute -right-2.5 top-1/2 h-5 w-5 -translate-y-1/2 rounded-full bg-black/20"
                    />

                    <div
                      className={`flex w-11 shrink-0 items-center justify-center border-r border-dashed border-black/20 px-1 py-2.5 ${paper.ticketTextClass}`}
                    >
                      <Gift className="h-4 w-4 opacity-75" />
                    </div>

                    <div
                      className={`flex min-w-0 flex-1 flex-col items-center px-3 py-2 text-center ${paper.ticketTextClass}`}
                    >
                      <div className="flex w-full items-center justify-between text-[10px] opacity-80">
                        <button
                          type="button"
                          onClick={cycleVoucherPreset}
                          className="inline-flex cursor-pointer items-center gap-0.5 hover:opacity-100"
                        >
                          <RefreshCw className="h-2.5 w-2.5" />
                          <span>换一款</span>
                        </button>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setPreviewScratch(true)}
                            className="cursor-pointer underline underline-offset-2 hover:opacity-100"
                          >
                            试刮
                          </button>
                          <button
                            type="button"
                            onClick={() => onVoucherChange({ enabled: false })}
                            className="cursor-pointer opacity-70 hover:opacity-100"
                          >
                            收起
                          </button>
                        </div>
                      </div>

                      <input
                        type="text"
                        maxLength={16}
                        aria-label="礼物券标题"
                        value={voucher.title}
                        onChange={(e) => onVoucherChange({ title: e.target.value })}
                        placeholder="礼物券标题"
                        className="font-serif-cn mt-0.5 w-full bg-transparent text-center text-[14.5px] font-bold tracking-wide focus:outline-none"
                      />
                      <input
                        type="text"
                        maxLength={34}
                        aria-label="礼物券承诺内容"
                        value={voucher.detail}
                        onChange={(e) => onVoucherChange({ detail: e.target.value })}
                        placeholder="填一句刮开后揭晓的承诺…"
                        className="font-serif-cn mt-0.5 w-full border-t border-black/10 bg-transparent pt-1 text-center text-[11px] font-medium opacity-85 focus:outline-none"
                      />
                    </div>
                  </div>
                )
              ) : (
                <ScratchVoucher voucher={voucher} compact atmosphere={atmosphere} />
              )}
            </div>
          ) : (
            editable &&
            onVoucherChange && (
              <div className="mt-2.5 flex justify-center">
                <button
                  type="button"
                  onClick={() => onVoucherChange({ enabled: true })}
                  className={`cursor-pointer text-[11.5px] underline underline-offset-4 opacity-75 transition hover:opacity-100 ${paper.mutedClass}`}
                >
                  + 夹一张金箔礼物券（约饭/奶茶/许愿）
                </button>
              </div>
            )
          )}
        </div>
      </article>

      {/* Strictly 2 Real-Outcome Action Buttons in Unbox Mode (Zero Fake Buttons) */}
      {!editable && (onSaveCard || onReply) && (
        <div className="flex flex-wrap items-center justify-center gap-2.5">
          {onSaveCard && (
            <button
              type="button"
              disabled={exporting}
              onClick={onSaveCard}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-5 py-2.5 text-xs font-semibold backdrop-blur-xl transition hover:brightness-110 active:scale-95 disabled:opacity-60 ${ui.ctaButtonClass}`}
            >
              <Download className="h-3.5 w-3.5" />
              <span>{exporting ? '正在保存…' : '保存高清贺卡'}</span>
            </button>
          )}

          {onReply && (
            <button
              type="button"
              onClick={onReply}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-4 py-2.5 text-xs font-medium backdrop-blur-xl transition active:scale-95 ${ui.chipActiveClass}`}
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>{isPreviewMode ? '回工坊继续改' : `给 ${cleanFrom} 回赠一张`}</span>
            </button>
          )}
        </div>
      )}
    </motion.div>
  );
};
