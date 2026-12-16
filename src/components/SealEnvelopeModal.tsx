import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { Check, Copy, QrCode } from 'lucide-react';
import { ATMOSPHERE_UI } from '../data/atmosphere';
import { getOccasionPack } from '../data/occasions';
import type { AtmosphereId, OccasionId } from '../types/studio';
import { playEnvelopeSlideSound, playUnboxRevealSound, playWaxChargeTick } from '../utils/musicBox';
import type { SealRitualPhase } from './ThreeBookCard';

interface SealEnvelopeModalProps {
  sealPhase: SealRitualPhase;
  toName: string;
  atmosphere: AtmosphereId;
  occasionId?: OccasionId;
  artworkUrl?: string;
  cssFilter?: string;
  canCopyLink: boolean;
  canNativeShare?: boolean;
  exportingPoster?: boolean;
  fallbackShareText?: string | null;
  hasTrackStatus?: boolean;
  onArrivalGlow?: () => void;
  onSendLetter?: () => void;
  onCopyShareLink: () => Promise<boolean> | boolean | void;
  onNativeShare?: () => void;
  onOpenUnboxPreview: () => void;
  onOpenTrack?: () => void;
  onExportSharePoster: () => void;
  onExportCardImage: () => void;
  onWriteAnother: () => void;
}

const PackingWhisper: React.FC<{ text: string; className: string }> = ({ text, className }) => {
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setVisible(false);
    }, 960);
    return () => window.clearTimeout(timer);
  }, []);

  return (
    <motion.p
      initial={{ opacity: 0, y: 6 }}
      animate={visible ? { opacity: 1, y: 0 } : { opacity: 0, y: -6 }}
      transition={{ duration: 0.28, ease: 'easeOut' }}
      className={`pointer-events-none absolute -bottom-9 left-1/2 -translate-x-1/2 whitespace-nowrap text-xs font-medium tracking-wide will-change-transform ${className}`}
    >
      {text}
    </motion.p>
  );
};

export const SealEnvelopeModal: React.FC<SealEnvelopeModalProps> = ({
  sealPhase,
  toName,
  atmosphere,
  occasionId = 'christmas',
  artworkUrl,
  cssFilter,
  canCopyLink,
  canNativeShare = false,
  exportingPoster = false,
  fallbackShareText = null,
  hasTrackStatus = false,
  onArrivalGlow,
  onCopyShareLink,
  onNativeShare,
  onOpenUnboxPreview,
  onOpenTrack,
  onExportSharePoster,
  onExportCardImage,
  onWriteAnother,
}) => {
  const [copied, setCopied] = useState(false);
  const onArrivalGlowRef = useRef(onArrivalGlow);
  onArrivalGlowRef.current = onArrivalGlow;
  const ui = ATMOSPHERE_UI[atmosphere];
  const pack = getOccasionPack(occasionId);
  const hasTo = Boolean(toName.trim());
  const displayTo = toName.trim() || '好友';
  const boxPosterUrl =
    atmosphere === 'aurora'
      ? '/envelopes/unbox-aurora-poster.jpg'
      : '/envelopes/unbox-warm-poster.jpg';

  useEffect(() => {
    if (sealPhase !== 'sent') {
      setCopied(false);
      return;
    }
    playEnvelopeSlideSound();
    const tickTimer = window.setTimeout(() => {
      playWaxChargeTick(2);
    }, 680);
    const arrivalTimer = window.setTimeout(() => {
      playUnboxRevealSound();
      onArrivalGlowRef.current?.();
    }, 1050);
    return () => {
      window.clearTimeout(tickTimer);
      window.clearTimeout(arrivalTimer);
    };
  }, [sealPhase]);

  useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => setCopied(false), 2500);
    return () => window.clearTimeout(timer);
  }, [copied]);

  if (sealPhase !== 'sent') return null;

  return (
    <div className="pointer-events-none fixed inset-0 z-30 flex items-center justify-center overflow-y-auto px-6 pb-6 pt-16 sm:absolute">
      <div className="pointer-events-auto flex max-w-[320px] flex-col items-center text-center">
        {/* Continuous Three-Act ~1.8s Gift Box Pack -> Seal -> Settle Keepsake Hero */}
        <motion.div
          initial={{ y: 78, scale: 1.34 }}
          animate={{ y: 0, scale: 1 }}
          transition={{ delay: 0.98, duration: 0.78, ease: [0.22, 1, 0.36, 1] }}
          className="relative mb-5 flex items-center justify-center will-change-transform"
        >
          <motion.div
            aria-hidden="true"
            initial={{ opacity: 0, scale: 0.72 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.22, duration: 0.85, ease: 'easeOut' }}
            style={{
              background:
                atmosphere === 'aurora'
                  ? 'radial-gradient(circle, rgba(168,214,255,0.42) 0%, rgba(168,214,255,0) 70%)'
                  : 'radial-gradient(circle, rgba(242,196,120,0.46) 0%, rgba(242,196,120,0) 70%)',
            }}
            className="pointer-events-none absolute -bottom-3 h-16 w-48 rounded-full will-change-transform"
          />

          <motion.div
            animate={{ y: [0, -5, 0] }}
            transition={{ delay: 1.78, duration: 3.6, repeat: Infinity, ease: 'easeInOut' }}
            className="relative will-change-transform"
          >
            {artworkUrl && (
              <motion.div
                initial={{ x: -42, y: -72, rotate: -5, scale: 1.48, opacity: 1 }}
                animate={{ x: 0, y: 0, rotate: 10, scale: 1, opacity: 1 }}
                transition={{ delay: 0.08, duration: 0.94, ease: [0.25, 1, 0.5, 1] }}
                className="pointer-events-none absolute -right-4 -top-3 z-0 h-[112px] w-[84px] overflow-hidden rounded-[12px] border border-white/50 shadow-[0_10px_24px_rgba(0,0,0,0.22)] will-change-transform"
              >
                <img
                  src={artworkUrl}
                  alt=""
                  style={cssFilter ? { filter: cssFilter } : undefined}
                  className="h-full w-full object-cover"
                />
              </motion.div>
            )}

            <motion.div
              initial={{ y: 62, scale: 0.88, opacity: 0 }}
              animate={{ y: 0, scale: 1, opacity: 1 }}
              transition={{ delay: 0.14, duration: 0.76, ease: [0.22, 1, 0.36, 1] }}
              className="relative z-10 aspect-[3/4] h-[194px] w-[146px] overflow-hidden rounded-[22px] shadow-[0_24px_48px_rgba(0,0,0,0.32)] ring-1 ring-white/25 will-change-transform"
            >
              <img
                src={boxPosterUrl}
                alt="圣诞丝绒礼盒"
                className="h-full w-full scale-[1.18] object-cover"
              />

              {/* Diagonal silk ribbon sheen */}
              <motion.div
                initial={{ x: '-130%', opacity: 0 }}
                animate={{ x: '135%', opacity: 0.84 }}
                transition={{ delay: 0.72, duration: 0.82, ease: 'easeInOut' }}
                style={{
                  background:
                    atmosphere === 'aurora'
                      ? 'linear-gradient(110deg, transparent 20%, rgba(226,242,255,0.52) 50%, transparent 80%)'
                      : 'linear-gradient(110deg, transparent 20%, rgba(255,240,198,0.55) 50%, transparent 80%)',
                }}
                className="pointer-events-none absolute inset-0 will-change-transform"
              />

              <motion.div
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.78, duration: 0.48, ease: 'easeOut' }}
                className="pointer-events-none absolute inset-x-3 bottom-2.5 flex justify-center will-change-transform"
              >
                <div className="max-w-full rounded-full border border-white/25 bg-black/45 px-2.5 py-0.5 text-center backdrop-blur-sm">
                  <p className="font-display truncate text-[11px] italic text-[#FFF7E6]">
                    To {displayTo}
                  </p>
                </div>
              </motion.div>
            </motion.div>
          </motion.div>

          <PackingWhisper
            text="正在将贺卡装入圣诞礼盒…"
            className={ui.sealAccentTextClass}
          />
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 22 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 1.24, duration: 0.62, ease: [0.22, 1, 0.36, 1] }}
          className="flex flex-col items-center will-change-transform"
        >
          <h2 className={`font-serif-cn text-xl font-semibold tracking-wide ${ui.headingClass}`}>
            {hasTo ? `写给 ${displayTo} 的${pack.name}已备好` : `你的${pack.name}已备好`}
          </h2>
          <p className={`mt-2 text-xs leading-relaxed ${ui.subTextClass}`}>
            发给{hasTo ? ` ${displayTo}` : '好友'}，TA 擦开窗雾即可展开你的专属礼盒
          </p>

          <button
            type="button"
            onClick={async () => {
              if (canCopyLink) {
                const ok = await onCopyShareLink();
                if (ok !== false) setCopied(true);
              } else {
                onExportCardImage();
              }
            }}
            className={`mt-7 inline-flex cursor-pointer items-center justify-center gap-2 rounded-full px-6 py-3 text-xs font-semibold backdrop-blur-xl transition hover:brightness-110 active:scale-95 ${ui.ctaButtonClass}`}
          >
            {canCopyLink ? (
              copied ? (
                <>
                  <Check className="h-4 w-4" />
                  <span>已复制邀请文案 · 去微信粘贴给 {displayTo}</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  <span>发给 {displayTo}（复制邀请链接）</span>
                </>
              )
            ) : (
              <span>保存高清贺卡发给 {displayTo}</span>
            )}
          </button>

          <button
            type="button"
            disabled={exportingPoster}
            onClick={onExportSharePoster}
            className={`mt-2.5 inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-full border px-5 py-2.5 text-xs font-medium backdrop-blur-xl transition active:scale-95 disabled:opacity-60 ${ui.glassPillInactive}`}
          >
            <QrCode className="h-3.5 w-3.5" />
            <span>{exportingPoster ? '正在生成拆礼海报…' : '保存扫码拆礼海报（微信/朋友圈）'}</span>
          </button>

          {fallbackShareText && (
            <div className="mt-4 w-full">
              <textarea
                readOnly
                rows={3}
                value={fallbackShareText}
                onFocus={(e) => e.currentTarget.select()}
                onClick={(e) => e.currentTarget.select()}
                className={`w-full resize-none rounded-xl border px-3 py-2 text-[11px] leading-relaxed backdrop-blur-md focus:outline-none ${ui.surfaceCardClass} ${ui.headingClass}`}
              />
              <p className={`mt-1 text-[10.5px] ${ui.mutedTextClass}`}>
                轻点上方文本框全选复制，粘贴发给 {displayTo}
              </p>
            </div>
          )}

          <div
            className={`mt-5 flex flex-wrap items-center justify-center gap-x-3 gap-y-1.5 text-[11px] font-medium ${ui.mutedTextClass}`}
          >
            {canNativeShare && canCopyLink && onNativeShare && (
              <>
                <button
                  type="button"
                  onClick={onNativeShare}
                  className="cursor-pointer opacity-85 transition hover:opacity-100"
                >
                  系统分享
                </button>
                <span aria-hidden="true" className="opacity-45">
                  ·
                </span>
              </>
            )}
            <button
              type="button"
              onClick={onExportCardImage}
              className="cursor-pointer opacity-85 transition hover:opacity-100"
            >
              保存纯贺卡图
            </button>
            <span aria-hidden="true" className="opacity-45">
              ·
            </span>
            <button
              type="button"
              onClick={onOpenUnboxPreview}
              className="cursor-pointer opacity-85 transition hover:opacity-100"
            >
              体验擦窗拆信
            </button>
            {hasTrackStatus && onOpenTrack && (
              <>
                <span aria-hidden="true" className="opacity-45">
                  ·
                </span>
                <button
                  type="button"
                  onClick={onOpenTrack}
                  className="cursor-pointer opacity-85 transition hover:opacity-100"
                >
                  查看 TA 拆封动态
                </button>
              </>
            )}
            <span aria-hidden="true" className="opacity-45">
              ·
            </span>
            <button
              type="button"
              onClick={onWriteAnother}
              className="cursor-pointer opacity-85 transition hover:opacity-100"
            >
              再写一封
            </button>
          </div>
        </motion.div>
      </div>
    </div>
  );
};
