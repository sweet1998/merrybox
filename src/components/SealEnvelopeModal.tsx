import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Check, Copy, Download, Gift, Loader2, QrCode, Sparkles, X } from 'lucide-react';
import { ATMOSPHERE_UI } from '../data/atmosphere';
import { getMerchCatalogItem, type PhysicalMerchItemId } from '../data/merchCatalog';
import { getOccasionPack } from '../data/occasions';
import type { AtmosphereId, OccasionId } from '../types/studio';
import { playEnvelopeSlideSound, playUnboxRevealSound, playWaxChargeTick } from '../utils/musicBox';
import type { GiftBoxMerchItem } from './GiftBoxMerchStrip';
import { MOCKUP_SPECS } from './previews/MerchMockupPreview';
import type { SealRitualPhase } from './ThreeBookCard';

const FEATURED_MERCH_IDS: PhysicalMerchItemId[] = ['postcard', 'keychain', 'mug'];

const WARM_MERCH_LABEL: Record<PhysicalMerchItemId, string> = {
  postcard: '棉卡明信片',
  keychain: '随身小挂件',
  mug: '暖手马克杯',
  tote: '暖冬帆布袋',
};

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
  exportingDigitalMerch?: GiftBoxMerchItem | null;
  fallbackShareText?: string | null;
  hasTrackStatus?: boolean;
  postActionTrigger?: number;
  onArrivalGlow?: () => void;
  onSendLetter?: () => void;
  onCopyShareLink: () => Promise<boolean> | boolean | void;
  onNativeShare?: () => void;
  onOpenUnboxPreview: () => void;
  onOpenTrack?: () => void;
  onOrderMerch?: (itemId: PhysicalMerchItemId) => void;
  onExportDigitalMerch?: (item: GiftBoxMerchItem) => void;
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
  exportingDigitalMerch = null,
  fallbackShareText = null,
  hasTrackStatus = false,
  postActionTrigger = 0,
  onArrivalGlow,
  onCopyShareLink,
  onNativeShare,
  onOpenUnboxPreview,
  onOpenTrack,
  onOrderMerch,
  onExportDigitalMerch,
  onExportSharePoster,
  onExportCardImage,
  onWriteAnother,
}) => {
  const [copied, setCopied] = useState(false);
  const [keepsakeTab, setKeepsakeTab] = useState<'physical' | 'digital'>('physical');
  const [showPostUpsell, setShowPostUpsell] = useState(false);
  const [upsellDismissed, setUpsellDismissed] = useState(false);
  const upsellTimerRef = useRef<number | null>(null);
  const lastPostTriggerRef = useRef(postActionTrigger);
  const onArrivalGlowRef = useRef(onArrivalGlow);
  onArrivalGlowRef.current = onArrivalGlow;
  const ui = ATMOSPHERE_UI[atmosphere];
  const isLight = atmosphere === 'cafe' || atmosphere === 'birthday';
  const pack = getOccasionPack(occasionId);
  const hasTo = Boolean(toName.trim());
  const displayTo = toName.trim() || '好友';
  const boxPosterUrl =
    occasionId === 'newyear'
      ? '/envelopes/box-newyear.jpg'
      : occasionId === 'birthday'
        ? '/envelopes/box-birthday.svg'
        : atmosphere === 'aurora'
          ? '/envelopes/unbox-aurora-poster.jpg'
          : '/envelopes/unbox-warm-poster.jpg';
  const packingWhisperText =
    occasionId === 'newyear'
      ? '正在将 2027 羊年福卡装入红金礼盒…'
      : occasionId === 'birthday'
        ? '正在将生日惊喜装入礼盒…'
        : '正在将贺卡装入圣诞礼盒…';
  const occasionBadgeLabel =
    occasionId === 'newyear' ? '羊年' : occasionId === 'birthday' ? '生日' : '圣诞';
  const digitalItems: ReadonlyArray<{ id: GiftBoxMerchItem; label: string; tag: string }> = [
    { id: 'redpacket', label: '节日海报', tag: '朋友圈配图' },
    { id: 'wallpaper', label: '锁屏壁纸', tag: '9:16 高清' },
    { id: 'avatar', label: `${occasionBadgeLabel}头像`, tag: '一键换装' },
  ];
  const lockTime = occasionId === 'newyear' ? '00:00' : occasionId === 'birthday' ? 'WISH' : '12:25';
  const lockDate = occasionId === 'newyear' ? '2027 丁未' : occasionId === 'birthday' ? 'BIRTHDAY' : 'DEC 25';
  const badgeChar = occasionId === 'newyear' ? '福' : occasionId === 'birthday' ? '✦' : '礼';
  const avatarRingClass =
    occasionId === 'newyear'
      ? 'from-[#B81D20] via-[#F7D785] to-[#8C1116]'
      : occasionId === 'birthday'
        ? 'from-[#E26886] via-[#FFE2B8] to-[#F5A8BC]'
        : 'from-[#B6292E] via-[#E8C988] to-[#1D5A3F]';

  const schedulePostUpsell = (delayMs: number) => {
    if (!onOrderMerch || upsellDismissed) return;
    if (upsellTimerRef.current !== null) {
      window.clearTimeout(upsellTimerRef.current);
    }
    upsellTimerRef.current = window.setTimeout(() => {
      setShowPostUpsell(true);
    }, delayMs);
  };

  useEffect(() => {
    if (sealPhase !== 'sent') {
      setCopied(false);
      setShowPostUpsell(false);
      setUpsellDismissed(false);
      if (upsellTimerRef.current !== null) {
        window.clearTimeout(upsellTimerRef.current);
        upsellTimerRef.current = null;
      }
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
      if (upsellTimerRef.current !== null) {
        window.clearTimeout(upsellTimerRef.current);
        upsellTimerRef.current = null;
      }
    };
  }, [sealPhase]);

  useEffect(() => {
    if (postActionTrigger === lastPostTriggerRef.current) return;
    lastPostTriggerRef.current = postActionTrigger;
    if (sealPhase === 'sent') {
      schedulePostUpsell(320);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [postActionTrigger, sealPhase]);

  useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => setCopied(false), 2500);
    return () => window.clearTimeout(timer);
  }, [copied]);

  if (sealPhase !== 'sent') return null;

  const featuredMockups = FEATURED_MERCH_IDS.map((id) => ({
    spec: MOCKUP_SPECS.find((item) => item.id === id)!,
    catalog: getMerchCatalogItem(id),
  })).filter((entry) => Boolean(entry.spec));

  const heroMockup = featuredMockups[0];

  const handleOpenMerch = (itemId: PhysicalMerchItemId) => {
    setShowPostUpsell(false);
    setUpsellDismissed(true);
    onOrderMerch?.(itemId);
  };

  return (
    <div className="pointer-events-none fixed inset-0 z-30 flex items-start justify-center overflow-y-auto overscroll-y-contain px-5 pb-12 pt-14 sm:absolute sm:items-center">
      <div className="pointer-events-auto flex w-full max-w-[356px] flex-col items-center text-center">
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
                occasionId === 'birthday'
                  ? 'radial-gradient(circle, rgba(244,158,184,0.44) 0%, rgba(244,158,184,0) 70%)'
                  : occasionId === 'newyear'
                    ? 'radial-gradient(circle, rgba(255,204,102,0.48) 0%, rgba(255,204,102,0) 70%)'
                    : atmosphere === 'aurora'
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
                alt={pack.name}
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
            text={packingWhisperText}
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
            发给{hasTo ? ` ${displayTo}` : '好友'}，TA {pack.unboxWipeHint}即可展开专属礼盒
          </p>

          <button
            type="button"
            onClick={async () => {
              if (canCopyLink) {
                const ok = await onCopyShareLink();
                if (ok !== false) {
                  setCopied(true);
                  schedulePostUpsell(900);
                }
              } else {
                onExportCardImage();
              }
            }}
            className={`mt-6 inline-flex cursor-pointer items-center justify-center gap-2 rounded-full px-6 py-3 text-xs font-semibold backdrop-blur-xl transition hover:brightness-110 active:scale-95 ${ui.ctaButtonClass}`}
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

          {/* Restrained Keepsake Preview Strip (Physical Custom Keepsakes + Free Matching Avatar/Wallpaper) */}
          {(onOrderMerch || onExportDigitalMerch) && featuredMockups.length > 0 && (
            <div
              className={`mt-5 w-full rounded-2xl border p-2.5 text-left backdrop-blur-xl ${ui.surfaceCardClass}`}
            >
              <div className="mb-2 flex items-center justify-between gap-2 px-0.5">
                <span className={`inline-flex items-center gap-1 text-[11px] font-semibold ${ui.headingClass}`}>
                  <Sparkles className={`h-3 w-3 shrink-0 ${ui.sealAccentTextClass}`} />
                  <span>
                    {keepsakeTab === 'physical'
                      ? '把这份心意，留成手边小物'
                      : `同款免费${occasionBadgeLabel}壁纸与头像`}
                  </span>
                </span>
                {onOrderMerch && onExportDigitalMerch ? (
                  <div
                    className={`inline-flex shrink-0 items-center rounded-full border p-0.5 text-[10px] font-medium ${
                      isLight
                        ? 'border-[#C9A87C]/35 bg-[#F4E6DC]/75'
                        : 'border-white/15 bg-black/25'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setKeepsakeTab('physical')}
                      className={`cursor-pointer rounded-full px-2 py-0.5 transition ${
                        keepsakeTab === 'physical'
                          ? ui.chipActiveClass
                          : `${ui.mutedTextClass} hover:opacity-100`
                      }`}
                    >
                      留成实物
                    </button>
                    <button
                      type="button"
                      onClick={() => setKeepsakeTab('digital')}
                      className={`cursor-pointer rounded-full px-2 py-0.5 transition ${
                        keepsakeTab === 'digital'
                          ? ui.chipActiveClass
                          : `${ui.mutedTextClass} hover:opacity-100`
                      }`}
                    >
                      头像壁纸
                    </button>
                  </div>
                ) : onOrderMerch ? (
                  <button
                    type="button"
                    onClick={() => handleOpenMerch('postcard')}
                    className={`shrink-0 cursor-pointer text-[10.5px] font-medium transition hover:opacity-100 ${ui.sealAccentTextClass}`}
                  >
                    暖心定制 · ¥19.9 起 →
                  </button>
                ) : null}
              </div>

              {keepsakeTab === 'physical' && onOrderMerch ? (
                <div className="grid grid-cols-3 gap-1.5">
                  {featuredMockups.map(({ spec, catalog }) => (
                    <button
                      key={spec.id}
                      type="button"
                      onClick={() => handleOpenMerch(spec.id)}
                      className={`group flex cursor-pointer flex-col overflow-hidden rounded-xl border p-1.5 text-left transition active:scale-95 ${
                        isLight
                          ? 'border-[#C9A87C]/35 bg-[#FFF9F4]/92 hover:border-[#B68B56]/60'
                          : 'border-white/12 bg-black/22 hover:border-white/25 hover:bg-black/32'
                      }`}
                    >
                      <div className="relative aspect-square w-full overflow-hidden rounded-lg bg-[#EAE2D3]">
                        <img
                          src={spec.bgUrl}
                          alt={catalog.title}
                          draggable={false}
                          className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                        />
                        {artworkUrl && (
                          <div
                            style={{
                              left: `${spec.slot.leftPct}%`,
                              top: `${spec.slot.topPct}%`,
                              width: `${spec.slot.widthPct}%`,
                              height: `${spec.slot.heightPct}%`,
                              borderRadius: `${Math.max(2, Math.round(spec.slot.radiusPx * 0.45))}px`,
                              mixBlendMode: spec.blendMultiply ? 'multiply' : 'normal',
                              opacity: spec.blendMultiply ? 0.92 : 0.94,
                            }}
                            className="pointer-events-none absolute overflow-hidden"
                          >
                            <img
                              src={artworkUrl}
                              alt=""
                              style={cssFilter ? { filter: cssFilter } : undefined}
                              className="h-full w-full object-cover"
                            />
                          </div>
                        )}
                      </div>
                      <p className={`mt-1 truncate text-[10.5px] font-semibold ${ui.headingClass}`}>
                        {WARM_MERCH_LABEL[spec.id] ?? catalog.shortLabel}
                      </p>
                      <p className={`text-[10px] font-bold ${ui.sealAccentTextClass}`}>
                        {catalog.price}
                      </p>
                    </button>
                  ))}
                </div>
              ) : (
                <div className="grid grid-cols-3 gap-1.5">
                  {digitalItems.map((item) => {
                    const isBusy = exportingDigitalMerch === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        disabled={Boolean(exportingDigitalMerch)}
                        onClick={() => onExportDigitalMerch?.(item.id)}
                        className={`group flex cursor-pointer flex-col items-center gap-1 overflow-hidden rounded-xl border p-1.5 text-center transition active:scale-95 disabled:opacity-65 ${
                          isLight
                            ? 'border-[#C9A87C]/35 bg-[#FFF9F4]/92 hover:border-[#B68B56]/60'
                            : 'border-white/12 bg-black/22 hover:border-white/25 hover:bg-black/32'
                        }`}
                      >
                        <div
                          className={`relative flex h-[66px] w-full items-center justify-center overflow-hidden rounded-lg p-1 ${
                            isLight ? 'bg-[#F2E4DC]/75' : 'bg-black/24'
                          }`}
                        >
                          {item.id === 'redpacket' && artworkUrl && (
                            <div className="relative aspect-[3/4] h-full overflow-hidden rounded-md border border-[#E6C57A]/70 shadow">
                              <img
                                src={artworkUrl}
                                alt="节日海报"
                                style={cssFilter ? { filter: cssFilter } : undefined}
                                className="h-full w-full object-cover"
                              />
                              <span className="absolute bottom-0.5 left-1/2 flex h-3.5 w-3.5 -translate-x-1/2 items-center justify-center rounded-full bg-gradient-to-br from-[#FCE5A6] to-[#D19E42] text-[7px] font-bold text-[#6E1216]">
                                {badgeChar}
                              </span>
                            </div>
                          )}
                          {item.id === 'wallpaper' && artworkUrl && (
                            <div className="relative aspect-[9/16] h-full overflow-hidden rounded-[7px] border border-white/40 bg-black shadow">
                              <img
                                src={artworkUrl}
                                alt="锁屏壁纸"
                                style={cssFilter ? { filter: cssFilter } : undefined}
                                className="h-full w-full object-cover"
                              />
                              <div className="absolute inset-x-0 top-1 text-center leading-none text-white/95 drop-shadow">
                                <p className="font-display text-[8px] font-semibold">{lockTime}</p>
                                <p className="text-[4.5px] opacity-80">{lockDate}</p>
                              </div>
                            </div>
                          )}
                          {item.id === 'avatar' && artworkUrl && (
                            <div
                              className={`relative flex h-11 w-11 items-center justify-center rounded-full bg-gradient-to-tr ${avatarRingClass} p-[2px] shadow`}
                            >
                              <div className="h-full w-full overflow-hidden rounded-full ring-1 ring-white/50">
                                <img
                                  src={artworkUrl}
                                  alt="专属头像"
                                  style={cssFilter ? { filter: cssFilter } : undefined}
                                  className="h-full w-full object-cover"
                                />
                              </div>
                            </div>
                          )}
                          <span
                            aria-hidden="true"
                            className="absolute bottom-1 right-1 flex h-4 w-4 items-center justify-center rounded-full bg-black/55 text-white/90"
                          >
                            {isBusy ? (
                              <Loader2 className="h-2.5 w-2.5 animate-spin" />
                            ) : (
                              <Download className="h-2.5 w-2.5" />
                            )}
                          </span>
                        </div>
                        <p className={`truncate text-[10.5px] font-semibold ${ui.headingClass}`}>
                          {isBusy ? '生成中…' : item.label}
                        </p>
                        <p className={`text-[9.5px] opacity-80 ${ui.mutedTextClass}`}>{item.tag}</p>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          <div
            className={`mt-4 flex flex-wrap items-center justify-center gap-x-3 gap-y-1.5 text-[11px] font-medium ${ui.mutedTextClass}`}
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

      {/* Non-Blocking Post-Action Soft Upsell Card (slides up smoothly AFTER user copies/saves) */}
      <AnimatePresence>
        {showPostUpsell && !upsellDismissed && onOrderMerch && heroMockup && (
          <motion.div
            initial={{ opacity: 0, y: 28, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.96 }}
            transition={{ type: 'spring', stiffness: 360, damping: 28 }}
            className={`pointer-events-auto fixed bottom-4 left-1/2 z-40 w-[calc(100%-24px)] max-w-[392px] -translate-x-1/2 rounded-2xl border p-3 text-left shadow-2xl backdrop-blur-xl sm:absolute ${ui.drawerClass}`}
          >
            <button
              type="button"
              aria-label="暂不需要"
              onClick={() => {
                setShowPostUpsell(false);
                setUpsellDismissed(true);
              }}
              className={`absolute right-2.5 top-2.5 cursor-pointer rounded-full p-1 opacity-70 transition hover:opacity-100 ${ui.mutedTextClass}`}
            >
              <X className="h-3.5 w-3.5" />
            </button>

            <div className="flex items-center gap-3 pr-5">
              <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-xl border border-white/20 bg-[#EAE2D3] shadow-md">
                <img
                  src={heroMockup.spec.bgUrl}
                  alt={heroMockup.catalog.title}
                  className="h-full w-full object-cover"
                />
                {artworkUrl && (
                  <div
                    style={{
                      left: `${heroMockup.spec.slot.leftPct}%`,
                      top: `${heroMockup.spec.slot.topPct}%`,
                      width: `${heroMockup.spec.slot.widthPct}%`,
                      height: `${heroMockup.spec.slot.heightPct}%`,
                      borderRadius: '3px',
                      mixBlendMode: heroMockup.spec.blendMultiply ? 'multiply' : 'normal',
                      opacity: 0.93,
                    }}
                    className="pointer-events-none absolute overflow-hidden"
                  >
                    <img
                      src={artworkUrl}
                      alt=""
                      style={cssFilter ? { filter: cssFilter } : undefined}
                      className="h-full w-full object-cover"
                    />
                  </div>
                )}
              </div>

              <div className="min-w-0 flex-1">
                <p className={`font-serif-cn text-xs font-bold leading-snug ${ui.headingClass}`}>
                  这份心意很珍贵，要留一件手边小物给 {displayTo} 吗？
                </p>
                <p className={`mt-0.5 text-[10.5px] leading-relaxed ${ui.mutedTextClass}`}>
                  把这张专属画面做成棉卡明信片或随身小挂件，让温暖一直都在
                </p>
              </div>
            </div>

            <div className="mt-2.5 flex items-center gap-2">
              <button
                type="button"
                onClick={() => handleOpenMerch('postcard')}
                className={`inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-full py-2 text-[11.5px] font-semibold transition hover:brightness-110 active:scale-95 ${ui.ctaButtonClass}`}
              >
                <Gift className="h-3.5 w-3.5" />
                <span>看看实物样子</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowPostUpsell(false);
                  setUpsellDismissed(true);
                }}
                className={`cursor-pointer rounded-full border px-3.5 py-2 text-[11px] font-medium transition active:scale-95 ${ui.glassPillInactive}`}
              >
                先留在线上
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
