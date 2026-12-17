import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { ArrowLeft, Check, Download, Gift, Sparkles, Volume2, VolumeX } from 'lucide-react';
import { getArtworkById } from '../data/artworks';
import {
  ATMOSPHERE_UI,
  resolveAtmosphere,
  syncDocumentAtmosphereColor,
} from '../data/atmosphere';
import {
  getOccasionPack,
  getOccasionTimeLockLabel,
  getOccasionTimeLockTargetMs,
} from '../data/occasions';
import type { SharedCardPayload } from '../services/shareCodec';
import { createShortCardShareUrl, reportCardOpened, submitVoucherReceipt } from '../services/shareCodec';
import type { AtmosphereId, CardReceipt, StudioState } from '../types/studio';
import {
  exportAvatar,
  exportGreetingCard,
  exportRedPacketCover,
  exportWallpaper,
} from '../utils/exporters';
import { primeMobileInteractiveMedia } from '../utils/mobileSensors';
import { playPageTurnSound, startMusicBox, stopMusicBox, unlockMobileAudio } from '../utils/musicBox';
import { CustomOrderModal } from './CustomOrderModal';
import { FoldableHolidayCard } from './FoldableHolidayCard';
import { FrostyWindowUnbox } from './FrostyWindowUnbox';
import { GiftBoxMerchStrip, type GiftBoxMerchItem } from './GiftBoxMerchStrip';
import { MagicCursorTrail } from './MagicCursorTrail';
import { Snowfall, type SnowStormTrigger } from './Snowfall';

interface ExportMeta {
  title: string;
  subtitle: string;
  dimensions: string;
}

interface UnboxCardViewProps {
  payload: SharedCardPayload;
  customArtworkUrl?: string | null;
  atmosphere?: AtmosphereId;
  cardId?: string | null;
  initialReceipt?: CardReceipt | null;
  isPreviewMode?: boolean;
  onBackToStudio: () => void;
  onReplyToSender?: (replyTo: string, replyFrom: string) => void;
  onExportReady: (dataUrl: string, filename: string, meta?: ExportMeta) => void;
}

function formatRemaining(ms: number): string {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const days = Math.floor(totalSec / 86400);
  const hours = Math.floor((totalSec % 86400) / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${days > 0 ? `${days}天 ` : ''}${pad(hours)}:${pad(mins)}:${pad(secs)}`;
}

export const UnboxCardView: React.FC<UnboxCardViewProps> = ({
  payload,
  customArtworkUrl = null,
  atmosphere,
  cardId = null,
  initialReceipt = null,
  isPreviewMode = false,
  onBackToStudio,
  onReplyToSender,
  onExportReady,
}) => {
  const [windowRevealed, setWindowRevealed] = useState(false);
  const [frostDismissed, setFrostDismissed] = useState(false);
  const [cardOpened, setCardOpened] = useState(false);
  const [receipt, setReceipt] = useState<CardReceipt | null>(initialReceipt);
  const [exporting, setExporting] = useState(false);
  const [exportingMerch, setExportingMerch] = useState<GiftBoxMerchItem | null>(null);
  const [musicPlaying, setMusicPlaying] = useState(false);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [bypassLock, setBypassLock] = useState(false);
  const [stormTrigger, setStormTrigger] = useState<SnowStormTrigger | null>(null);
  const [orderModalOpen, setOrderModalOpen] = useState(false);
  const [unboxToast, setUnboxToast] = useState<string | null>(null);
  const dismissTimerRef = useRef<number | null>(null);
  const autoOpenTimerRef = useRef<number | null>(null);
  const openedReportedRef = useRef(false);

  const showUnboxToast = (msg: string) => {
    setUnboxToast(msg);
    window.setTimeout(() => {
      setUnboxToast((curr) => (curr === msg ? null : curr));
    }, 3000);
  };

  useEffect(() => {
    setReceipt(initialReceipt);
  }, [initialReceipt]);

  const occasionId = payload.occasionId ?? 'christmas';
  const pack = getOccasionPack(occasionId);
  const resolvedAtmo =
    atmosphere ??
    resolveAtmosphere(customArtworkUrl ? 'upload' : 'preset', payload.presetId, occasionId);
  const ui = ATMOSPHERE_UI[resolvedAtmo];
  const targetMs = getOccasionTimeLockTargetMs(occasionId, payload.timeLock);
  const remainingMs = targetMs ? Math.max(0, targetMs - nowMs) : 0;
  const isLocked = Boolean(targetMs && remainingMs > 0 && !bypassLock);

  const toLabel = payload.toName.trim();
  const fromLabel = payload.fromName.trim() || 'TA';

  useEffect(() => {
    const prevTitle = document.title;
    document.title = toLabel
      ? `写给 ${toLabel} 的${pack.name} · MerryBox`
      : `你有一份${pack.name} · MerryBox`;
    const onFirstGesture = () => unlockMobileAudio();
    window.addEventListener('pointerdown', onFirstGesture, { once: true, passive: true });
    return () => {
      document.title = prevTitle;
      window.removeEventListener('pointerdown', onFirstGesture);
    };
  }, [toLabel, pack.name]);

  useEffect(() => {
    if (!targetMs || remainingMs <= 0) return;
    const timer = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [targetMs, remainingMs]);

  useEffect(() => {
    return () => {
      stopMusicBox();
      if (dismissTimerRef.current !== null) {
        window.clearTimeout(dismissTimerRef.current);
      }
      if (autoOpenTimerRef.current !== null) {
        window.clearTimeout(autoOpenTimerRef.current);
      }
    };
  }, []);

  const triggerSnowStorm = (x?: number, y?: number) => {
    setStormTrigger((prev) => ({ id: (prev?.id ?? 0) + 1, x, y }));
  };

  const artwork = getArtworkById(payload.presetId);
  const artworkUrl = customArtworkUrl || artwork.dataUrl;

  useEffect(() => {
    syncDocumentAtmosphereColor(resolvedAtmo);
  }, [resolvedAtmo]);

  const stickersWithUid = payload.stickers.map((s, idx) => ({
    ...s,
    uid: `shared-${idx}`,
  }));

  const buildMockStudioState = (): StudioState => ({
    occasionId,
    artworkSource: customArtworkUrl ? 'upload' : 'preset',
    presetId: payload.presetId,
    uploadedDataUrl: customArtworkUrl,
    filterId: payload.filterId,
    stickers: stickersWithUid,
    selectedStickerUid: null,
    blessing: {
      toName: payload.toName,
      fromName: payload.fromName,
      recipientType: 'friend',
      tone: 'warm',
      text: payload.text,
      source: 'curated',
    },
    cardTemplate: payload.cardTemplate,
    redPacketBadge: 'gold-frame',
    showSafeZone: false,
    avatarSubMode: 'avatar',
    avatarFrame: 'holly-wreath',
    showWallpaperCountdown: true,
    merchType: 'all',
    envelopeStyle: payload.envelopeStyle,
    waxSeal: payload.waxSeal,
    musicTrack: payload.musicTrack,
    timeLock: payload.timeLock,
    voucher: payload.voucher,
  });

  const startBoxMusic = () => {
    if (musicPlaying) return;
    if (payload.musicTrack && payload.musicTrack !== 'none') {
      startMusicBox(payload.musicTrack);
      setMusicPlaying(true);
    }
  };

  const handleOpenCardManually = () => {
    if (!windowRevealed || cardOpened) return;
    if (autoOpenTimerRef.current !== null) {
      window.clearTimeout(autoOpenTimerRef.current);
      autoOpenTimerRef.current = null;
    }
    playPageTurnSound();
    setCardOpened(true);
  };

  const handleFrostRevealed = () => {
    setWindowRevealed(true);
    triggerSnowStorm();
    startBoxMusic();
    if (!isPreviewMode && cardId && !openedReportedRef.current) {
      openedReportedRef.current = true;
      void reportCardOpened(cardId).then((next) => {
        if (next) setReceipt(next);
      });
    }
    if (dismissTimerRef.current !== null) {
      window.clearTimeout(dismissTimerRef.current);
    }
    if (autoOpenTimerRef.current !== null) {
      window.clearTimeout(autoOpenTimerRef.current);
    }
    dismissTimerRef.current = window.setTimeout(() => {
      setFrostDismissed(true);
    }, 460);
    autoOpenTimerRef.current = window.setTimeout(() => {
      playPageTurnSound();
      setCardOpened(true);
    }, 780);
  };

  const toggleMusic = (e: React.MouseEvent) => {
    e.stopPropagation();
    primeMobileInteractiveMedia();
    if (musicPlaying) {
      stopMusicBox();
      setMusicPlaying(false);
    } else if (payload.musicTrack && payload.musicTrack !== 'none') {
      startMusicBox(payload.musicTrack);
      setMusicPlaying(true);
    }
  };

  const handleSaveCard = async () => {
    setExporting(true);
    try {
      const res = await exportGreetingCard(buildMockStudioState());
      onExportReady(res.dataUrl, res.filename, {
        title: res.title,
        subtitle: res.subtitle,
        dimensions: res.dimensions,
      });
    } finally {
      setExporting(false);
    }
  };

  const handleExportMerch = async (item: GiftBoxMerchItem) => {
    setExportingMerch(item);
    try {
      const mockState = buildMockStudioState();
      const res =
        item === 'redpacket'
          ? await exportRedPacketCover(mockState)
          : item === 'wallpaper'
            ? await exportWallpaper(mockState)
            : await exportAvatar(mockState);
      onExportReady(res.dataUrl, res.filename, {
        title: res.title,
        subtitle: res.subtitle,
        dimensions: res.dimensions,
      });
    } finally {
      setExportingMerch(null);
    }
  };

  return (
    <div
      onDoubleClick={(e) => {
        if ((e.target as HTMLElement | null)?.closest('button, input, textarea, a')) return;
        triggerSnowStorm(e.clientX, e.clientY);
      }}
      className={`fixed inset-0 flex h-[100dvh] flex-col items-center overflow-x-hidden overflow-y-auto overscroll-y-contain px-4 py-4 transition-colors duration-700 ${ui.stageClass}`}
    >
      <Snowfall
        stormTrigger={stormTrigger}
        atmosphere={resolvedAtmo}
        particleMode={pack.particleMode}
        onShakeDetected={() => triggerSnowStorm()}
      />
      <MagicCursorTrail atmosphere={resolvedAtmo} />

      {/* Top Bar */}
      <header className="relative z-40 flex w-full max-w-[404px] shrink-0 items-center justify-between">
        {isPreviewMode ? (
          <button
            type="button"
            onClick={() => {
              stopMusicBox();
              onBackToStudio();
            }}
            className={`inline-flex cursor-pointer items-center gap-1 rounded-full px-3 py-1.5 text-xs font-semibold transition active:scale-95 ${
              !windowRevealed
                ? 'border border-black/12 bg-white/70 text-[#231B18] shadow-sm backdrop-blur-md hover:bg-white/90'
                : `-ml-2 opacity-85 hover:opacity-100 ${ui.mutedTextClass}`
            }`}
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            返回工坊
          </button>
        ) : (
          <span
            className={`font-display text-xs tracking-[0.22em] ${
              !windowRevealed
                ? 'rounded-full border border-black/10 bg-white/60 px-2.5 py-1 text-[#231B18]/85 backdrop-blur-md'
                : ui.sealAccentTextClass
            }`}
          >
            MERRYBOX
          </span>
        )}

        <div className="flex items-center gap-1.5">
          {windowRevealed && payload.musicTrack !== 'none' && (
            <button
              type="button"
              onClick={toggleMusic}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs backdrop-blur-md transition ${ui.glassPillInactive}`}
            >
              {musicPlaying ? (
                <>
                  <Volume2 className="h-3.5 w-3.5" />
                  八音盒
                </>
              ) : (
                <>
                  <VolumeX className="h-3.5 w-3.5 opacity-60" />
                  静音
                </>
              )}
            </button>
          )}
        </div>
      </header>

      {/* Two-Beat Organic Reveal: Frosted Closed Cover -> Admire -> Smooth Auto-Unfold */}
      <main
        className={`relative z-10 flex w-full max-w-[404px] flex-1 flex-col items-center justify-start py-2 transition-transform duration-500 ease-out ${
          windowRevealed ? 'pointer-events-auto scale-100' : 'pointer-events-none scale-[0.985]'
        }`}
      >
        <div className="mt-1 flex w-full flex-col items-center gap-3.5 pb-6">
          <FoldableHolidayCard
            isOpen={cardOpened}
            atmosphere={resolvedAtmo}
            occasionId={occasionId}
            artworkUrl={artworkUrl}
            filterId={payload.filterId}
            stickers={stickersWithUid}
            toName={payload.toName}
            fromName={payload.fromName}
            blessingText={payload.text}
            voucher={payload.voucher}
            mode="unbox"
            initialReceipt={receipt}
            canClaim={!isPreviewMode && Boolean(cardId)}
            onClaimReceipt={
              !isPreviewMode && cardId
                ? async (reaction, replyNote) => {
                    const next = await submitVoucherReceipt(cardId, reaction, replyNote);
                    if (next) setReceipt(next);
                    return next;
                  }
                : undefined
            }
            onOpenCard={handleOpenCardManually}
          />

          {cardOpened && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.55, ease: [0.22, 1, 0.36, 1] }}
              className="w-full space-y-3.5"
            >
              <div className="flex flex-wrap items-center justify-center gap-2.5">
                <button
                  type="button"
                  disabled={exporting}
                  onClick={handleSaveCard}
                  className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-5 py-2.5 text-xs font-semibold backdrop-blur-xl transition hover:brightness-110 active:scale-95 disabled:opacity-60 ${ui.ctaButtonClass}`}
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>{exporting ? '正在保存…' : '保存高清贺卡'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    stopMusicBox();
                    if (!isPreviewMode && onReplyToSender) {
                      onReplyToSender(payload.fromName, payload.toName);
                    } else {
                      onBackToStudio();
                    }
                  }}
                  className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-4 py-2.5 text-xs font-medium backdrop-blur-xl transition active:scale-95 ${ui.chipActiveClass}`}
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>{isPreviewMode ? '回工坊继续改' : `给 ${fromLabel} 回赠一张`}</span>
                </button>
              </div>

              <GiftBoxMerchStrip
                artworkUrl={artworkUrl}
                filterId={payload.filterId}
                atmosphere={resolvedAtmo}
                occasionId={occasionId}
                mode="unbox"
                fromName={payload.fromName}
                exportingItem={exportingMerch}
                onSelectItem={(item) => {
                  void handleExportMerch(item);
                }}
              />

              <div
                className={`mx-auto flex w-full max-w-[388px] items-center justify-between gap-3 rounded-2xl border px-3.5 py-2.5 backdrop-blur-xl ${ui.surfaceCardClass}`}
              >
                <div className="min-w-0">
                  <p className={`font-serif-cn truncate text-xs font-semibold ${ui.headingClass}`}>
                    把这份温暖，留成手边的小物
                  </p>
                  <p className={`mt-0.5 truncate text-[10.5px] ${ui.mutedTextClass}`}>
                    棉卡明信片 ¥19.9 · 随身小挂件 ¥24.9 · 暖手马克杯 ¥39.9
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setOrderModalOpen(true)}
                  className={`inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-full px-3.5 py-1.5 text-[11px] font-semibold transition hover:brightness-110 active:scale-95 ${ui.ctaButtonClass}`}
                >
                  <Gift className="h-3 w-3" />
                  <span>留作纪念</span>
                </button>
              </div>
            </motion.div>
          )}
        </div>
      </main>

      <CustomOrderModal
        open={orderModalOpen}
        atmosphere={resolvedAtmo}
        artworkUrl={artworkUrl}
        filterId={payload.filterId}
        initialItemId="postcard"
        existingCardId={cardId}
        ensureCardId={
          !cardId
            ? async () => {
                const res = await createShortCardShareUrl(buildMockStudioState());
                return res.ok && res.mode === 'short' ? { id: res.id, shareUrl: res.url } : null;
              }
            : undefined
        }
        onToast={showUnboxToast}
        onClose={() => setOrderModalOpen(false)}
      />

      {unboxToast && (
        <div className="fixed left-1/2 top-14 z-50 flex max-w-[360px] -translate-x-1/2 items-center gap-2 rounded-full border border-[#D4AF6A]/50 bg-[#14202E]/95 px-4 py-2 text-xs text-[#F2F8FF] shadow-2xl">
          <Check className="h-3.5 w-3.5 shrink-0 text-[#9CE6FF]" />
          <span>{unboxToast}</span>
        </div>
      )}

      {/* Interactive Frosted Winter Window Veil Directly Above the Real Card */}
      {!frostDismissed && (
        <FrostyWindowUnbox
          atmosphere={resolvedAtmo}
          occasionId={occasionId}
          toName={payload.toName}
          fromName={payload.fromName}
          isLocked={isLocked}
          lockLabel={getOccasionTimeLockLabel(occasionId, payload.timeLock)}
          remainingText={formatRemaining(remainingMs)}
          isPreviewMode={isPreviewMode}
          onBypassLock={() => setBypassLock(true)}
          onStartMusic={startBoxMusic}
          onRevealed={handleFrostRevealed}
        />
      )}
    </div>
  );
};
