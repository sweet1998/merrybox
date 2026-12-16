import React, { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeft,
  Check,
  ChevronDown,
  Download,
  Gift,
  MailOpen,
  PackageCheck,
  Palette,
  PenLine,
  Send,
  Snowflake,
  UserCircle2,
  WalletCards,
} from 'lucide-react';
import { getArtworkById } from './data/artworks';
import { getFilterById } from './data/filters';
import { ATMOSPHERE_UI, defaultEnvelopeForAtmosphere, resolveAtmosphere, syncDocumentAtmosphereColor } from './data/atmosphere';
import type { PhysicalMerchItemId } from './data/merchCatalog';
import {
  ALL_OCCASION_VOUCHER_DETAILS,
  getOccasionPack,
  OCCASION_LIST,
  pickOccasionBlessing,
  resolveOccasionFromQuery,
} from './data/occasions';
import { AssetEditorSheet, type AssetEditorSection } from './components/AssetEditorSheet';
import { MagicCursorTrail } from './components/MagicCursorTrail';
import { GreetingCardPreview } from './components/previews/GreetingCardPreview';
import { Snowfall, type SnowStormTrigger } from './components/Snowfall';
import type { SealRitualPhase } from './components/ThreeBookCard';
import { generateChristmasBlessing } from './services/blessingService';
import {
  canEncodeShareLink,
  createShortCardShareUrl,
  decodeCardFromUrl,
  extractShortCardId,
  extractTrackToken,
  fetchCardStatus,
  fetchShortCardById,
  studioStateToSharedPayload,
  type CreateShortShareResult,
  type SharedCardPayload,
} from './services/shareCodec';
import { fetchDefaultOccasion } from './services/merchOrderService';
import { loadSentCards, saveSentCard, updateSentCardReceipt } from './services/sentCardsStore';
import type {
  AvatarFrameId,
  BlessingState,
  CardReceipt,
  ExportResult,
  FilterId,
  MerchTypeId,
  MusicTrackId,
  OccasionId,
  RedPacketBadgeId,
  SentCardRecord,
  StickerInstance,
  StudioState,
  TimeLockId,
  VoucherState,
} from './types/studio';
import {
  exportAvatar,
  exportGreetingCard,
  exportMerchShowcase,
  exportRedPacketCover,
  exportSharePoster,
  exportWallpaper,
  resolveArtworkUrl,
} from './utils/exporters';
import { primeMobileInteractiveMedia } from './utils/mobileSensors';
import { stopMusicBox, unlockMobileAudio } from './utils/musicBox';

import { CustomOrderModal } from './components/CustomOrderModal';
import { SealEnvelopeModal } from './components/SealEnvelopeModal';
import { SentCardsModal } from './components/SentCardsModal';

const ExportModal = lazy(() =>
  import('./components/ExportModal').then((m) => ({ default: m.ExportModal }))
);
const UnboxCardView = lazy(() =>
  import('./components/UnboxCardView').then((m) => ({ default: m.UnboxCardView }))
);
const RedPacketPreview = lazy(() =>
  import('./components/previews/RedPacketPreview').then((m) => ({ default: m.RedPacketPreview }))
);
const AvatarWallpaperPreview = lazy(() =>
  import('./components/previews/AvatarWallpaperPreview').then((m) => ({
    default: m.AvatarWallpaperPreview,
  }))
);
const MerchMockupPreview = lazy(() =>
  import('./components/previews/MerchMockupPreview').then((m) => ({
    default: m.MerchMockupPreview,
  }))
);

type MerchBundleTab = 'redpacket' | 'avatar' | 'merch';

function buildInitialState(): { state: StudioState; explicitOccasion: boolean } {
  const { occasionId, explicit } =
    typeof window !== 'undefined'
      ? resolveOccasionFromQuery(window.location.search)
      : { occasionId: 'christmas' as OccasionId, explicit: false };
  const pack = getOccasionPack(occasionId);
  const presetAtmo = getArtworkById(pack.defaultPresetId).atmosphere;
  const firstVoucher = pack.voucherPresets[0];

  return {
    explicitOccasion: explicit,
    state: {
      occasionId,
      artworkSource: 'preset',
      presetId: pack.defaultPresetId,
      uploadedDataUrl: null,
      filterId: 'original',
      stickers: [],
      selectedStickerUid: null,
      blessing: {
        toName: '',
        fromName: '',
        recipientType: 'lover',
        tone: 'warm',
        text: pickOccasionBlessing(occasionId, 'lover', 'warm', ''),
        source: 'curated',
      },
      cardTemplate: 'foil',
      redPacketBadge: 'gold-frame',
      showSafeZone: false,
      avatarSubMode: 'avatar',
      avatarFrame: 'holly-wreath',
      showWallpaperCountdown: true,
      merchType: 'all',
      envelopeStyle: defaultEnvelopeForAtmosphere(presetAtmo),
      waxSeal: 'heart',
      musicTrack: pack.defaultMusicTrack,
      timeLock: 'none',
      voucher: {
        enabled: true,
        title: firstVoucher.title,
        detail: firstVoucher.detail,
      },
    },
  };
}

export function App(): React.ReactElement {
  const initialBoot = useMemo(() => buildInitialState(), []);
  const sharedCardFromUrl = useMemo<SharedCardPayload | null>(
    () => decodeCardFromUrl(window.location.search),
    []
  );
  const shortCardId = useMemo<string | null>(
    () => extractShortCardId(window.location.pathname, window.location.search),
    []
  );
  const trackToken = useMemo<string | null>(() => extractTrackToken(window.location.search), []);

  const [state, setState] = useState<StudioState>(initialBoot.state);
  const [loadedShortCard, setLoadedShortCard] = useState<{
    payload: SharedCardPayload;
    customArtworkUrl?: string | null;
    receipt?: CardReceipt | null;
  } | null>(null);
  const [loadingShortCard, setLoadingShortCard] = useState<boolean>(
    Boolean(shortCardId && !trackToken)
  );
  const [standaloneTrackRecord, setStandaloneTrackRecord] = useState<SentCardRecord | null>(null);
  const [loadingStandaloneTrack, setLoadingStandaloneTrack] = useState<boolean>(
    Boolean(shortCardId && trackToken)
  );
  const [sentCards, setSentCards] = useState<SentCardRecord[]>(() => loadSentCards());
  const [sentModalOpen, setSentModalOpen] = useState(false);
  const [customOrderOpen, setCustomOrderOpen] = useState(false);
  const [customOrderItem, setCustomOrderItem] = useState<PhysicalMerchItemId>('postcard');
  const [occasionMenuOpen, setOccasionMenuOpen] = useState(false);
  const orderCardCacheRef = useRef<{ fingerprint: string; id: string; shareUrl: string } | null>(
    null
  );
  const userTouchedOccasionRef = useRef(initialBoot.explicitOccasion);
  const [viewMode, setViewMode] = useState<'studio' | 'bundle'>('studio');
  const [bundleTab, setBundleTab] = useState<MerchBundleTab>('redpacket');
  const [isBookOpen, setIsBookOpen] = useState(false);
  const [isEditingLetter, setIsEditingLetter] = useState(false);
  const [activeSheet, setActiveSheet] = useState<'visual' | null>(null);
  const [visualSection, setVisualSection] = useState<AssetEditorSection>('artwork');
  const [sealPhase, setSealPhase] = useState<SealRitualPhase>('idle');
  const [generatingBlessing, setGeneratingBlessing] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [exportingPoster, setExportingPoster] = useState(false);
  const [exportResult, setExportResult] = useState<ExportResult | null>(null);
  const [unboxPreviewOpen, setUnboxPreviewOpen] = useState(false);
  const [dismissedUrlShare, setDismissedUrlShare] = useState(false);
  const [showUnsignedPrompt, setShowUnsignedPrompt] = useState(false);
  const [fallbackShareText, setFallbackShareText] = useState<string | null>(null);
  const [preparedShareUrl, setPreparedShareUrl] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [stormTrigger, setStormTrigger] = useState<SnowStormTrigger | null>(null);
  const preparingShareRef = useRef<Promise<CreateShortShareResult> | null>(null);
  const savedShortIdsRef = useRef<Set<string>>(new Set());

  const occasionPack = getOccasionPack(state.occasionId);
  const atmosphere = resolveAtmosphere(state.artworkSource, state.presetId);
  const ui = ATMOSPHERE_UI[atmosphere];
  const artworkUrl = resolveArtworkUrl(state);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    window.setTimeout(() => {
      setToastMessage((curr) => (curr === msg ? null : curr));
    }, 3200);
  };

  useEffect(() => {
    const onFirstGesture = () => unlockMobileAudio();
    window.addEventListener('pointerdown', onFirstGesture, { once: true, passive: true });
    return () => window.removeEventListener('pointerdown', onFirstGesture);
  }, []);

  useEffect(() => {
    syncDocumentAtmosphereColor(atmosphere);
  }, [atmosphere]);

  useEffect(() => {
    document.title = `MerryBox · ${occasionPack.brandSubtitle}`;
  }, [occasionPack.brandSubtitle]);

  const applyOccasionPack = (nextOccasionId: OccasionId, silent = false) => {
    const nextPack = getOccasionPack(nextOccasionId);
    setOccasionMenuOpen(false);
    setState((prev) => {
      const nextPresetId =
        prev.artworkSource === 'preset' ? nextPack.defaultPresetId : prev.presetId;
      const nextEnvelope =
        prev.artworkSource === 'preset'
          ? defaultEnvelopeForAtmosphere(getArtworkById(nextPresetId).atmosphere)
          : prev.envelopeStyle;
      const nextText =
        prev.blessing.source === 'custom'
          ? prev.blessing.text
          : pickOccasionBlessing(
              nextOccasionId,
              prev.blessing.recipientType,
              prev.blessing.tone,
              prev.blessing.toName
            );
      const isPresetVoucher = ALL_OCCASION_VOUCHER_DETAILS.includes(prev.voucher.title);
      const nextVoucher = isPresetVoucher
        ? { ...prev.voucher, ...nextPack.voucherPresets[0] }
        : prev.voucher;
      return {
        ...prev,
        occasionId: nextOccasionId,
        presetId: nextPresetId,
        envelopeStyle: nextEnvelope,
        musicTrack: nextPack.defaultMusicTrack,
        timeLock: 'none',
        blessing: { ...prev.blessing, text: nextText },
        voucher: nextVoucher,
      };
    });
    if (!silent) {
      showToast(`已切换为「${nextPack.name}」主题`);
    }
  };

  useEffect(() => {
    if (initialBoot.explicitOccasion || shortCardId || sharedCardFromUrl) return;
    let active = true;
    void fetchDefaultOccasion().then((serverDefault) => {
      if (!active || userTouchedOccasionRef.current || serverDefault === 'christmas') return;
      applyOccasionPack(serverDefault, true);
    });
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    let startX = 0;
    let startY = 0;

    const onTouchStart = (e: TouchEvent) => {
      if (e.touches.length !== 1) return;
      startX = e.touches[0].clientX;
      startY = e.touches[0].clientY;
    };

    const onTouchMove = (e: TouchEvent) => {
      if (e.touches.length !== 1) return;
      const touch = e.touches[0];
      const dx = touch.clientX - startX;
      const dy = touch.clientY - startY;
      if (Math.abs(dy) <= Math.abs(dx)) return;

      const target = e.target as HTMLElement | null;
      if (!target) {
        e.preventDefault();
        return;
      }

      if (target.tagName === 'CANVAS' || target.tagName === 'INPUT') {
        return;
      }

      let el: HTMLElement | null = target;
      while (el && el !== document.documentElement) {
        const style = window.getComputedStyle(el);
        const overflowY = style.overflowY;
        const canScroll =
          (overflowY === 'auto' || overflowY === 'scroll') &&
          el.scrollHeight > el.clientHeight + 1;
        if (canScroll) {
          const atTop = el.scrollTop <= 0;
          const atBottom = el.scrollTop + el.clientHeight >= el.scrollHeight - 1;
          if ((dy > 0 && !atTop) || (dy < 0 && !atBottom)) {
            return;
          }
          break;
        }
        el = el.parentElement;
      }

      if (e.cancelable) {
        e.preventDefault();
      }
    };

    document.addEventListener('touchstart', onTouchStart, { passive: true });
    document.addEventListener('touchmove', onTouchMove, { passive: false });
    return () => {
      document.removeEventListener('touchstart', onTouchStart);
      document.removeEventListener('touchmove', onTouchMove);
    };
  }, []);

  useEffect(() => {
    if (!shortCardId || trackToken) return;
    let active = true;
    fetchShortCardById(shortCardId).then((card) => {
      if (!active) return;
      setLoadingShortCard(false);
      if (card) {
        setLoadedShortCard(card);
      } else {
        window.history.replaceState({}, '', '/');
        showToast('这封来信链接已失效或不存在，为你打开工坊写一封新的吧');
      }
    });
    return () => {
      active = false;
    };
  }, [shortCardId, trackToken]);

  useEffect(() => {
    if (!shortCardId || !trackToken) return;
    let active = true;
    fetchCardStatus(shortCardId, trackToken).then((status) => {
      if (!active) return;
      setLoadingStandaloneTrack(false);
      if (status) {
        setStandaloneTrackRecord({
          id: status.id,
          ownerToken: trackToken,
          toName: status.toName,
          fromName: status.fromName,
          voucherTitle: status.voucherTitle,
          createdAt: status.createdAt,
          shareUrl: `${window.location.origin}/c/${status.id}`,
          receipt: status.receipt,
        });
      } else {
        window.history.replaceState({}, '', '/');
        showToast('追踪链接已失效或无权限查看，为你打开工坊');
      }
    });
    return () => {
      active = false;
    };
  }, [shortCardId, trackToken]);

  const recordPreparedShare = (res: CreateShortShareResult) => {
    if (!res.ok || res.mode !== 'short' || !res.ownerToken) return;
    if (savedShortIdsRef.current.has(res.id)) return;
    savedShortIdsRef.current.add(res.id);
    const next = saveSentCard({
      id: res.id,
      ownerToken: res.ownerToken,
      toName: state.blessing.toName.trim(),
      fromName: state.blessing.fromName.trim(),
      voucherTitle: state.voucher.enabled ? state.voucher.title.trim() : '',
      createdAt: Date.now(),
      shareUrl: res.url,
      receipt: null,
    });
    setSentCards(next);
  };

  useEffect(() => {
    if (sealPhase !== 'sent') {
      setPreparedShareUrl(null);
      preparingShareRef.current = null;
      return;
    }
    let cancelled = false;
    const promise = createShortCardShareUrl(state);
    preparingShareRef.current = promise;
    promise.then((res) => {
      if (!cancelled && res.ok) {
        setPreparedShareUrl(res.url);
        recordPreparedShare(res);
      }
    });
    return () => {
      cancelled = true;
    };
    // Only pre-generate once when entering 'sent'
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sealPhase]);

  const triggerSnowStorm = (x?: number, y?: number) => {
    setStormTrigger((prev) => ({ id: (prev?.id ?? 0) + 1, x, y }));
  };

  const selectPresetWithAtmosphere = (presetId: string) => {
    const nextAtmo = getArtworkById(presetId).atmosphere;
    setState((prev) => ({
      ...prev,
      artworkSource: 'preset',
      presetId,
      envelopeStyle: defaultEnvelopeForAtmosphere(nextAtmo),
    }));
  };

  const startSealRitual = () => {
    setFallbackShareText(null);
    setShowUnsignedPrompt(false);
    setActiveSheet(null);
    setSealPhase('sent');
  };

  const handleRequestSeal = () => {
    if (!state.blessing.toName.trim() && !state.blessing.fromName.trim()) {
      setShowUnsignedPrompt(true);
      return;
    }
    startSealRitual();
  };

  if (loadingShortCard && !dismissedUrlShare) {
    return (
      <div className="flex min-h-[100dvh] flex-col items-center justify-center bg-[#060C18] px-6 text-center text-[#F2F8FF]">
        <div className="mb-3 h-8 w-8 animate-spin rounded-full border-2 border-white/20 border-t-[#9CE6FF]" />
        <p className="font-serif-cn text-sm tracking-wide text-[#DCE9F8]">正在展开圣诞来信…</p>
      </div>
    );
  }

  if (loadingStandaloneTrack && !dismissedUrlShare) {
    return (
      <div className="flex min-h-[100dvh] flex-col items-center justify-center bg-[#060C18] px-6 text-center text-[#F2F8FF]">
        <div className="mb-3 h-8 w-8 animate-spin rounded-full border-2 border-white/20 border-t-[#9CE6FF]" />
        <p className="font-serif-cn text-sm tracking-wide text-[#DCE9F8]">正在读取礼盒动态…</p>
      </div>
    );
  }

  if (standaloneTrackRecord && !dismissedUrlShare) {
    return (
      <div className={`min-h-[100dvh] ${ui.stageClass}`}>
        <SentCardsModal
          open
          standaloneMode
          atmosphere={atmosphere}
          records={[standaloneTrackRecord]}
          onUpdateReceipt={(id, receipt) => {
            setStandaloneTrackRecord((prev) => (prev && prev.id === id ? { ...prev, receipt } : prev));
            setSentCards(updateSentCardReceipt(id, receipt));
          }}
          onCopyText={async (text, label) => {
            try {
              await navigator.clipboard.writeText(text);
              showToast(label);
              return true;
            } catch {
              showToast('复制失败，请长按链接手动复制');
              return false;
            }
          }}
          onClose={() => {
            setStandaloneTrackRecord(null);
            setDismissedUrlShare(true);
            window.history.replaceState({}, '', '/');
          }}
        />
        {toastMessage && (
          <div className="fixed left-1/2 top-14 z-50 flex max-w-[360px] -translate-x-1/2 items-center gap-2 rounded-full border border-[#D4AF6A]/50 bg-[#14202E]/95 px-4 py-2 text-xs text-[#F2F8FF] shadow-2xl">
            <Check className="h-3.5 w-3.5 shrink-0 text-[#9CE6FF]" />
            <span>{toastMessage}</span>
          </div>
        )}
      </div>
    );
  }

  const activeSharedCard = sharedCardFromUrl
    ? {
        payload: sharedCardFromUrl,
        customArtworkUrl: null as string | null,
        receipt: null as CardReceipt | null,
      }
    : loadedShortCard;

  if (activeSharedCard && !dismissedUrlShare) {
    const sharedAtmo = resolveAtmosphere('preset', activeSharedCard.payload.presetId);
    return (
      <Suspense fallback={null}>
        <UnboxCardView
          payload={activeSharedCard.payload}
          customArtworkUrl={activeSharedCard.customArtworkUrl}
          cardId={sharedCardFromUrl ? null : shortCardId}
          initialReceipt={activeSharedCard.receipt ?? null}
          onBackToStudio={() => {
            stopMusicBox();
            setDismissedUrlShare(true);
            window.history.replaceState({}, '', '/');
          }}
          onReplyToSender={(replyTo, replyFrom) => {
            stopMusicBox();
            setState((prev) => ({
              ...prev,
              blessing: {
                ...prev.blessing,
                toName: replyTo,
                fromName: replyFrom,
              },
            }));
            setIsBookOpen(true);
            setIsEditingLetter(true);
            setSealPhase('idle');
            setDismissedUrlShare(true);
            window.history.replaceState({}, '', '/');
            showToast('已为你填好收信人，直接在贺卡上写回信吧');
          }}
          onExportReady={(dataUrl, filename, meta) =>
            setExportResult({
              title: meta?.title ?? '圣诞专属贺卡',
              subtitle: meta?.subtitle ?? '长按图片或点击下载即可保存',
              dimensions: meta?.dimensions ?? '1080 × 1440 px',
              filename,
              dataUrl,
            })
          }
        />
        <ExportModal
          result={exportResult}
          atmosphere={sharedAtmo}
          onClose={() => setExportResult(null)}
        />
      </Suspense>
    );
  }

  if (unboxPreviewOpen) {
    return (
      <Suspense fallback={null}>
        <UnboxCardView
          payload={studioStateToSharedPayload(state)}
          customArtworkUrl={state.artworkSource === 'upload' ? state.uploadedDataUrl : null}
          atmosphere={atmosphere}
          isPreviewMode
          onBackToStudio={() => {
            stopMusicBox();
            setUnboxPreviewOpen(false);
          }}
          onExportReady={(dataUrl, filename, meta) =>
            setExportResult({
              title: meta?.title ?? '圣诞专属贺卡',
              subtitle: meta?.subtitle ?? '冷压棉纸质感高清竖版贺卡图（含祝福语与贴纸）',
              dimensions: meta?.dimensions ?? '1080 × 1440 px',
              filename,
              dataUrl,
            })
          }
        />
        <ExportModal
          result={exportResult}
          atmosphere={atmosphere}
          onClose={() => setExportResult(null)}
        />
      </Suspense>
    );
  }

  const updateBlessing = (patch: Partial<BlessingState>) => {
    setState((prev) => ({
      ...prev,
      blessing: { ...prev.blessing, ...patch },
    }));
  };

  const updateVoucher = (patch: Partial<VoucherState>) => {
    setState((prev) => ({
      ...prev,
      voucher: { ...prev.voucher, ...patch },
    }));
  };

  const handleGenerateAI = async () => {
    setGeneratingBlessing(true);
    try {
      const result = await generateChristmasBlessing({
        occasionId: state.occasionId,
        recipientType: state.blessing.recipientType,
        tone: state.blessing.tone,
        toName: state.blessing.toName,
        fromName: state.blessing.fromName,
        currentText: state.blessing.text,
      });
      updateBlessing({ text: result.text, source: result.source });
    } finally {
      setGeneratingBlessing(false);
    }
  };

  const handleAddSticker = (presetId: string) => {
    const SAFE_STICKER_SLOTS: ReadonlyArray<{ x: number; y: number; rotation: number }> = [
      { x: 80, y: 24, rotation: 10 },
      { x: 20, y: 24, rotation: -10 },
      { x: 82, y: 66, rotation: -8 },
      { x: 18, y: 66, rotation: 8 },
    ];
    const uid = `st-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const slot = SAFE_STICKER_SLOTS[state.stickers.length % SAFE_STICKER_SLOTS.length];
    const nextSticker: StickerInstance = {
      uid,
      presetId,
      x: slot.x,
      y: slot.y,
      scale: 1,
      rotation: slot.rotation,
    };
    setIsBookOpen(false);
    setState((prev) => ({
      ...prev,
      stickers: [...prev.stickers, nextSticker],
      selectedStickerUid: uid,
    }));
  };

  const handleMoveSticker = (uid: string, x: number, y: number) => {
    setState((prev) => ({
      ...prev,
      stickers: prev.stickers.map((s) => (s.uid === uid ? { ...s, x, y } : s)),
    }));
  };

  const handleUpdateSticker = (uid: string, patch: Partial<StickerInstance>) => {
    setState((prev) => ({
      ...prev,
      stickers: prev.stickers.map((s) => (s.uid === uid ? { ...s, ...patch } : s)),
    }));
  };

  const handleRemoveSticker = (uid: string) => {
    setState((prev) => ({
      ...prev,
      stickers: prev.stickers.filter((s) => s.uid !== uid),
      selectedStickerUid: prev.selectedStickerUid === uid ? null : prev.selectedStickerUid,
    }));
  };

  const handleExport = async (target: 'card' | MerchBundleTab) => {
    setExporting(true);
    try {
      let result: ExportResult;
      if (target === 'card') {
        result = await exportGreetingCard(state);
      } else if (target === 'redpacket') {
        result = await exportRedPacketCover(state);
      } else if (target === 'avatar') {
        result =
          state.avatarSubMode === 'avatar'
            ? await exportAvatar(state)
            : await exportWallpaper(state);
      } else {
        result = await exportMerchShowcase(state);
      }
      setExportResult(result);
    } catch (err) {
      showToast(err instanceof Error ? err.message : '图片导出失败，请重试');
    } finally {
      setExporting(false);
    }
  };

  const handleExportSharePoster = async () => {
    setExportingPoster(true);
    try {
      let shareUrl = preparedShareUrl;
      if (!shareUrl) {
        const res = preparingShareRef.current
          ? await preparingShareRef.current
          : await createShortCardShareUrl(state);
        if (!res.ok) {
          showToast(res.reason);
          await handleExport('card');
          return;
        }
        shareUrl = res.url;
        setPreparedShareUrl(res.url);
        recordPreparedShare(res);
      }
      const result = await exportSharePoster(state, shareUrl);
      setExportResult(result);
    } catch (err) {
      showToast(err instanceof Error ? err.message : '海报生成失败，请重试');
    } finally {
      setExportingPoster(false);
    }
  };

  const buildShareInvitationBody = (s: StudioState): string => {
    const to = s.blessing.toName.trim();
    const from = s.blessing.fromName.trim();
    const occ = s.occasionId;
    if (occ === 'newyear') {
      if (to && from) return `${from} 给 ${to} 留了一份 2027 跨年礼盒，点开擦亮窗景查收 ✨`;
      if (to) return `写给 ${to} 的 2027 跨年礼盒已备好，点开擦亮窗景查收 ✨`;
      if (from) return `${from} 给你留了一份 2027 跨年礼盒，点开擦亮窗景查收 ✨`;
      return '给你留了一份 2027 跨年礼盒，点开擦亮窗景查收 ✨';
    }
    if (occ === 'birthday') {
      if (to && from) return `${from} 给 ${to} 准备了一份生日惊喜礼盒，点开擦亮微光查收 🎂`;
      if (to) return `写给 ${to} 的生日惊喜礼盒已备好，点开擦亮微光查收 🎂`;
      if (from) return `${from} 给你准备了一份生日惊喜礼盒，点开擦亮微光查收 🎂`;
      return '给你准备了一份生日惊喜礼盒，点开擦亮微光查收 🎂';
    }
    if (to && from) {
      return `${from} 给 ${to} 留了一扇圣诞冬日窗，点开擦开窗雾查收 ❄️`;
    }
    if (to) {
      return `写给 ${to} 的圣诞冬日来信已凝好窗雾，点开擦开查收 ❄️`;
    }
    if (from) {
      return `${from} 给你留了一扇圣诞冬日窗，点开擦开窗雾查收 ❄️`;
    }
    return '给你留了一扇圣诞冬日窗，点开擦开窗雾查收 ❄️';
  };

  const writeClipboardWithFallback = async (shareText: string): Promise<boolean> => {
    try {
      await navigator.clipboard.writeText(shareText);
      setFallbackShareText(null);
      showToast('已复制，去微信粘贴发给 TA');
      return true;
    } catch {
      setFallbackShareText(shareText);
      showToast('请轻点下方链接框复制给 TA');
      return false;
    }
  };

  const handleCopyShareLink = async (): Promise<boolean> => {
    if (preparedShareUrl) {
      return writeClipboardWithFallback(`${buildShareInvitationBody(state)}\n${preparedShareUrl}`);
    }
    const res = preparingShareRef.current
      ? await preparingShareRef.current
      : await createShortCardShareUrl(state);
    if (!res.ok) {
      showToast(res.reason);
      return false;
    }
    setPreparedShareUrl(res.url);
    recordPreparedShare(res);
    return writeClipboardWithFallback(`${buildShareInvitationBody(state)}\n${res.url}`);
  };

  const handleNativeShare = async () => {
    let shareUrl = preparedShareUrl;
    if (!shareUrl) {
      const res = preparingShareRef.current
        ? await preparingShareRef.current
        : await createShortCardShareUrl(state);
      if (!res.ok) {
        showToast(res.reason);
        return;
      }
      shareUrl = res.url;
      setPreparedShareUrl(res.url);
      recordPreparedShare(res);
    }
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: 'MerryBox · 圣诞来信',
          text: buildShareInvitationBody(state),
          url: shareUrl,
        });
        return;
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') return;
      }
    }
    await writeClipboardWithFallback(`${buildShareInvitationBody(state)}\n${shareUrl}`);
  };

  const handleWriteAnother = () => {
    setFallbackShareText(null);
    setSealPhase('idle');
    setState((prev) => ({
      ...prev,
      blessing: {
        ...prev.blessing,
        toName: '',
        text: pickOccasionBlessing(
          prev.occasionId,
          prev.blessing.recipientType,
          prev.blessing.tone,
          '',
          prev.blessing.text
        ),
        source: 'curated',
      },
    }));
    setActiveSheet(null);
    setIsBookOpen(true);
    showToast('已备好新信纸，写给下一位朋友吧');
  };

  const openLetterFocus = () => {
    setActiveSheet(null);
    setIsBookOpen(true);
    setIsEditingLetter(true);
  };

  const openCustomOrder = (itemId: PhysicalMerchItemId) => {
    setCustomOrderItem(itemId);
    setCustomOrderOpen(true);
  };

  const ensureStudioOrderCardId = async (): Promise<{ id: string; shareUrl: string } | null> => {
    const fingerprint = JSON.stringify({
      artworkSource: state.artworkSource,
      presetId: state.presetId,
      uploadedDataUrl: state.uploadedDataUrl?.slice(0, 128) ?? null,
      uploadedLen: state.uploadedDataUrl?.length ?? 0,
      filterId: state.filterId,
      stickers: state.stickers,
      blessing: state.blessing,
    });
    if (orderCardCacheRef.current?.fingerprint === fingerprint) {
      return {
        id: orderCardCacheRef.current.id,
        shareUrl: orderCardCacheRef.current.shareUrl,
      };
    }
    const res = await createShortCardShareUrl(state);
    if (res.ok && res.mode === 'short') {
      recordPreparedShare(res);
      orderCardCacheRef.current = { fingerprint, id: res.id, shareUrl: res.url };
      return { id: res.id, shareUrl: res.url };
    }
    return null;
  };

  const bundleExportLabel =
    bundleTab === 'redpacket'
      ? '保存节日分享海报'
      : bundleTab === 'avatar'
        ? state.avatarSubMode === 'avatar'
          ? '保存圣诞头像'
          : '保存锁屏壁纸'
        : '保存实拍周边套装';

  return (
    <div
      onDoubleClick={(e) => {
        if ((e.target as HTMLElement | null)?.closest('button, input, textarea, a')) return;
        triggerSnowStorm(e.clientX, e.clientY);
      }}
      className={`fixed inset-0 h-[100dvh] overflow-hidden overscroll-none transition-colors duration-700 sm:relative sm:inset-auto sm:min-h-[100dvh] sm:py-5 ${ui.stageClass}`}
    >
      <Snowfall
        stormTrigger={stormTrigger}
        atmosphere={atmosphere}
        particleMode={occasionPack.particleMode}
        onShakeDetected={() => triggerSnowStorm()}
      />
      <MagicCursorTrail atmosphere={atmosphere} />

      {/* Mobile-first auto-atmosphere shell */}
      <div
        className={`relative z-10 mx-auto flex h-full w-full max-w-[430px] flex-col overflow-hidden backdrop-blur-md transition-colors duration-700 sm:h-[min(844px,calc(100dvh-2.5rem))] sm:min-h-[680px] sm:rounded-[36px] ${ui.shellClass}`}
      >
        {/* Top Header with Segmented Card / Merch Switch */}
        <header className="relative z-40 flex shrink-0 items-center justify-between gap-2 px-3.5 py-2.5">
          {sealPhase !== 'idle' && viewMode === 'studio' ? (
            <button
              type="button"
              onClick={() => {
                setFallbackShareText(null);
                setSealPhase('idle');
              }}
              className={`-ml-1.5 inline-flex cursor-pointer items-center gap-1 rounded-full px-2.5 py-1.5 text-xs font-medium opacity-85 transition hover:opacity-100 active:scale-95 ${ui.mutedTextClass}`}
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              返回贺卡
            </button>
          ) : (
            <div className="relative flex items-center gap-1">
              <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-[#D1433E] to-[#A62925] text-[#FFF8EC] shadow-sm ring-1 ring-white/25">
                <Gift className="h-3.5 w-3.5" />
              </div>
              <span className={`font-serif-cn text-[13px] font-bold tracking-tight ${ui.headingClass}`}>
                MerryBox
              </span>
              {sealPhase === 'idle' && viewMode === 'studio' && (
                <button
                  type="button"
                  onClick={() => setOccasionMenuOpen((prev) => !prev)}
                  aria-expanded={occasionMenuOpen}
                  aria-label="切换节日主题"
                  className={`inline-flex cursor-pointer items-center gap-0.5 whitespace-nowrap rounded-full border px-1.5 py-0.5 text-[10px] font-semibold backdrop-blur-md transition active:scale-95 ${ui.glassPillInactive}`}
                >
                  <span>{occasionPack.shortName}</span>
                  <ChevronDown className="h-2.5 w-2.5" />
                </button>
              )}

              {occasionMenuOpen && (
                <div
                  className={`absolute left-0 top-9 z-50 w-36 rounded-2xl border p-1.5 shadow-2xl backdrop-blur-xl ${ui.drawerClass}`}
                >
                  {OCCASION_LIST.map((item) => {
                    const active = item.id === state.occasionId;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          userTouchedOccasionRef.current = true;
                          applyOccasionPack(item.id);
                        }}
                        className={`flex w-full cursor-pointer items-center justify-between rounded-xl px-2.5 py-1.5 text-left text-xs font-medium transition ${
                          active ? ui.chipActiveClass : `hover:bg-white/10 ${ui.subTextClass}`
                        }`}
                      >
                        <span>{item.name}</span>
                        {active && <Check className="h-3 w-3" />}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {sealPhase === 'idle' && (
            <div
              role="tablist"
              aria-label="创作模式切换"
              className={`inline-flex items-center rounded-full border p-0.5 backdrop-blur-md ${ui.surfaceCardClass}`}
            >
              <button
                type="button"
                role="tab"
                aria-selected={viewMode === 'studio'}
                onClick={() => setViewMode('studio')}
                className={`cursor-pointer rounded-full px-2.5 py-1 text-[11px] font-semibold transition ${
                  viewMode === 'studio' ? ui.chipActiveClass : ui.mutedTextClass
                }`}
              >
                贺卡
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={viewMode === 'bundle'}
                onClick={() => {
                  setActiveSheet(null);
                  setState((prev) => ({ ...prev, selectedStickerUid: null }));
                  setViewMode('bundle');
                }}
                className={`cursor-pointer rounded-full px-2.5 py-1 text-[11px] font-semibold transition ${
                  viewMode === 'bundle' ? ui.chipActiveClass : ui.mutedTextClass
                }`}
              >
                周边
              </button>
            </div>
          )}

          <div className="flex shrink-0 items-center gap-1">
            <button
              type="button"
              aria-label="飘一场雪"
              title="飘一场 5 秒浪漫雪花"
              onClick={() => {
                primeMobileInteractiveMedia();
                triggerSnowStorm();
              }}
              className={`inline-flex h-7 w-7 items-center justify-center rounded-full border backdrop-blur-md transition active:scale-90 ${ui.iconBtnClass}`}
            >
              <Snowflake className="h-3.5 w-3.5" />
            </button>

            {sealPhase === 'idle' && sentCards.length > 0 && (
              <button
                type="button"
                onClick={() => setSentModalOpen(true)}
                className={`inline-flex cursor-pointer items-center gap-1 whitespace-nowrap rounded-full border px-2 py-1 text-[10.5px] font-medium backdrop-blur-md transition active:scale-95 ${ui.glassPillInactive}`}
              >
                <PackageCheck className="h-3 w-3" />
                <span>已寄 {sentCards.length}</span>
              </button>
            )}

            {sealPhase === 'idle' && (
              <button
                type="button"
                onClick={() => {
                  setActiveSheet(null);
                  setUnboxPreviewOpen(true);
                }}
                className={`inline-flex cursor-pointer items-center gap-1 whitespace-nowrap rounded-full border px-2 py-1 text-[10.5px] font-medium backdrop-blur-md transition ${ui.accentBadgeClass}`}
              >
                <MailOpen className="h-3 w-3" />
                拆礼预览
              </button>
            )}
          </div>
        </header>

        {viewMode === 'studio' ? (
          <>
            {/* Pure Stage for Top-Fold Card & One-Shot Gift Box Dispatch */}
            <main
              className={`flex flex-1 flex-col items-center justify-start overflow-x-hidden px-3 pt-1 ${
                isBookOpen && sealPhase === 'idle'
                  ? 'overflow-y-auto overscroll-y-contain'
                  : 'overflow-hidden overscroll-none'
              } ${sealPhase === 'idle' ? 'pb-20' : 'pb-10'}`}
            >
              <div className="w-full">
                <GreetingCardPreview
                  state={state}
                  artworkUrl={artworkUrl}
                  atmosphere={atmosphere}
                  isBookOpen={isBookOpen}
                  isEditingLetter={isEditingLetter}
                  sealPhase={sealPhase}
                  generatingBlessing={generatingBlessing}
                  hideHint={activeSheet === 'visual'}
                  onBookOpenChange={(open) => {
                    setIsBookOpen(open);
                    if (!open) setIsEditingLetter(false);
                    if (open && activeSheet === 'visual') setActiveSheet(null);
                  }}
                  onRequestEdit={() => setIsEditingLetter(true)}
                  onFinishEdit={() => setIsEditingLetter(false)}
                  onBlessingChange={updateBlessing}
                  onVoucherChange={updateVoucher}
                  onGenerateAI={() => void handleGenerateAI()}
                  onOpenVisualEditor={() => {
                    setVisualSection('artwork');
                    setActiveSheet('visual');
                  }}
                  onSwitchPreset={selectPresetWithAtmosphere}
                  onQuickUploadPhoto={(uploadedDataUrl) => {
                    setState((prev) => ({
                      ...prev,
                      artworkSource: 'upload',
                      uploadedDataUrl,
                      envelopeStyle: defaultEnvelopeForAtmosphere('market'),
                    }));
                    showToast('合照已装框，点下方「装扮」可调滤镜和贴纸');
                  }}
                  onRestorePresetArtwork={() =>
                    setState((prev) => ({
                      ...prev,
                      artworkSource: 'preset',
                      envelopeStyle: defaultEnvelopeForAtmosphere(
                        getArtworkById(prev.presetId).atmosphere
                      ),
                    }))
                  }
                  onSealComplete={() => {
                    setSealPhase('sent');
                    triggerSnowStorm();
                  }}
                  onSendLetter={() => {
                    setSealPhase('sent');
                    triggerSnowStorm();
                  }}
                  onBookOpenStorm={() => triggerSnowStorm()}
                />
              </div>

              {/* Borderless One-Shot Gift Box Dispatch & Share View */}
              {sealPhase !== 'idle' && (
                <SealEnvelopeModal
                  sealPhase={sealPhase}
                  toName={state.blessing.toName.trim() || 'TA'}
                  atmosphere={atmosphere}
                  occasionId={state.occasionId}
                  artworkUrl={artworkUrl}
                  cssFilter={getFilterById(state.filterId).cssFilter}
                  canCopyLink={
                    canEncodeShareLink(state) ||
                    state.artworkSource === 'upload' ||
                    Boolean(preparedShareUrl)
                  }
                  canNativeShare={
                    typeof navigator !== 'undefined' && typeof navigator.share === 'function'
                  }
                  exportingPoster={exportingPoster}
                  fallbackShareText={fallbackShareText}
                  hasTrackStatus={sentCards.length > 0}
                  onArrivalGlow={() => triggerSnowStorm()}
                  onSendLetter={() => {
                    setSealPhase('sent');
                    triggerSnowStorm();
                  }}
                  onCopyShareLink={handleCopyShareLink}
                  onNativeShare={handleNativeShare}
                  onOpenUnboxPreview={() => setUnboxPreviewOpen(true)}
                  onOpenTrack={() => setSentModalOpen(true)}
                  onExportSharePoster={() => {
                    void handleExportSharePoster();
                  }}
                  onExportCardImage={() => {
                    void handleExport('card');
                  }}
                  onWriteAnother={handleWriteAnother}
                />
              )}
            </main>

            {/* Non-blocking Floating Tray for Visual Styling with Spring Slide + Drag-to-Close */}
            <AnimatePresence>
              {sealPhase === 'idle' && activeSheet === 'visual' && (
                <motion.div
                  initial={{ opacity: 0, y: 42, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 36, scale: 0.96 }}
                  transition={{ type: 'spring', stiffness: 360, damping: 28 }}
                  drag="y"
                  dragConstraints={{ top: 0, bottom: 180 }}
                  dragElastic={0.18}
                  onDragEnd={(_, info) => {
                    if (info.offset.y > 65 || info.velocity.y > 380) {
                      setActiveSheet(null);
                    }
                  }}
                  className="fixed bottom-[68px] left-1/2 z-30 w-full max-w-[430px] -translate-x-1/2 px-3 sm:absolute"
                >
                  <AssetEditorSheet
                    state={state}
                    atmosphere={atmosphere}
                    occasionId={state.occasionId}
                    activeSection={visualSection}
                    onSectionChange={(sec) => {
                      setVisualSection(sec);
                    }}
                    onSelectPreset={selectPresetWithAtmosphere}
                    onUploadPhoto={(uploadedDataUrl) =>
                      setState((prev) => ({
                        ...prev,
                        artworkSource: 'upload',
                        uploadedDataUrl,
                        envelopeStyle: defaultEnvelopeForAtmosphere('market'),
                      }))
                    }
                    onSelectFilter={(filterId: FilterId) =>
                      setState((prev) => ({ ...prev, filterId }))
                    }
                    onAddSticker={handleAddSticker}
                    onUpdateSticker={handleUpdateSticker}
                    onRemoveSticker={handleRemoveSticker}
                    onSelectMusic={(musicTrack: MusicTrackId) =>
                      setState((prev) => ({ ...prev, musicTrack }))
                    }
                    onSelectTimeLock={(timeLock: TimeLockId) =>
                      setState((prev) => ({ ...prev, timeLock }))
                    }
                    onClose={() => setActiveSheet(null)}
                  />
                </motion.div>
              )}
            </AnimatePresence>

            {/* Sleek Floating Translucent Pills (Spring Tactile Feedback) */}
            <AnimatePresence>
              {sealPhase === 'idle' && (
                <motion.div
                  initial={{ opacity: 0, y: 18 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 16 }}
                  transition={{ duration: 0.25 }}
                  className="pointer-events-none fixed bottom-4 left-1/2 z-30 flex w-full max-w-[430px] -translate-x-1/2 items-center justify-center gap-2 px-3 sm:absolute"
                >
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.94 }}
                    onClick={() => {
                      if (activeSheet === 'visual') {
                        setActiveSheet(null);
                      } else {
                        setActiveSheet('visual');
                      }
                    }}
                    className={`pointer-events-auto inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2.5 text-xs font-medium shadow-lg backdrop-blur-xl transition ${
                      activeSheet === 'visual' ? ui.chipActiveClass : ui.glassPillInactive
                    }`}
                  >
                    <Palette className="h-3.5 w-3.5" />
                    <span>装扮</span>
                  </motion.button>

                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.94 }}
                    onClick={() => {
                      if (isBookOpen && isEditingLetter) {
                        setIsEditingLetter(false);
                        setIsBookOpen(false);
                      } else {
                        openLetterFocus();
                      }
                    }}
                    className={`pointer-events-auto inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2.5 text-xs font-medium shadow-lg backdrop-blur-xl transition ${
                      isBookOpen && isEditingLetter ? ui.chipActiveClass : ui.glassPillInactive
                    }`}
                  >
                    <PenLine className="h-3.5 w-3.5" />
                    <span>{isBookOpen && isEditingLetter ? '合上封面' : '写祝福'}</span>
                  </motion.button>

                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.94 }}
                    onClick={handleRequestSeal}
                    className={`pointer-events-auto inline-flex items-center justify-center gap-1.5 rounded-full px-5 py-2.5 text-xs font-semibold backdrop-blur-xl transition hover:brightness-110 ${ui.ctaButtonClass}`}
                  >
                    <Send className="h-3.5 w-3.5" />
                    <span>{isBookOpen ? '写好了 · 送给 TA' : '送给 TA'}</span>
                  </motion.button>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Gentle Unsigned Reminder Modal before Sealing */}
            <AnimatePresence>
              {sealPhase === 'idle' && showUnsignedPrompt && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.18 }}
                  className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm"
                  onClick={() => setShowUnsignedPrompt(false)}
                >
                  <motion.div
                    initial={{ opacity: 0, scale: 0.92, y: 16 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.94, y: 12 }}
                    transition={{ type: 'spring', stiffness: 380, damping: 28 }}
                    onClick={(e) => e.stopPropagation()}
                    className={`w-full max-w-[330px] rounded-3xl border p-5 text-center shadow-2xl backdrop-blur-xl ${ui.drawerClass}`}
                  >
                    <div className="mx-auto mb-3 flex h-10 w-10 items-center justify-center rounded-full bg-white/10">
                      <Send className={`h-4 w-4 ${ui.sealAccentTextClass}`} />
                    </div>
                    <h3 className={`font-serif-cn text-base font-bold ${ui.headingClass}`}>
                      还没写上 TA 的名字呢
                    </h3>
                    <p className={`mt-1.5 text-xs leading-relaxed ${ui.subTextClass}`}>
                      署上名字和专属祝福，TA 擦开冬日雾窗就能一眼看到这份心意
                    </p>
                    <div className="mt-5 flex flex-col gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setShowUnsignedPrompt(false);
                          openLetterFocus();
                        }}
                        className={`w-full rounded-full py-2.5 text-xs font-semibold transition hover:brightness-110 active:scale-95 ${ui.ctaButtonClass}`}
                      >
                        去写上名字和祝福
                      </button>
                      <button
                        type="button"
                        onClick={startSealRitual}
                        className={`w-full rounded-full border py-2 text-xs font-medium transition active:scale-95 ${ui.glassPillInactive}`}
                      >
                        就这样直接送出
                      </button>
                    </div>
                  </motion.div>
                </motion.div>
              )}
            </AnimatePresence>
          </>
        ) : (
          /* 同款圣诞周边礼包视图 */
          <main className="flex-1 space-y-4 overflow-y-auto overscroll-y-contain px-4 pb-8 pt-2">
            <div className="text-center">
              <h2 className={`font-serif-cn text-base font-bold ${ui.headingClass}`}>
                同款圣诞周边礼包
              </h2>
              <p className={`mt-0.5 text-[11px] ${ui.subTextClass}`}>
                已自动同步你定制的封面与贴纸，一键导出整套物料
              </p>
            </div>

            <div className={`grid grid-cols-3 gap-1.5 rounded-2xl border p-1 ${ui.surfaceCardClass}`}>
              {(
                [
                  { id: 'redpacket', label: '节日海报', icon: WalletCards },
                  { id: 'avatar', label: '头像壁纸', icon: UserCircle2 },
                  { id: 'merch', label: '实拍周边', icon: Gift },
                ] as const
              ).map((tab) => {
                const Icon = tab.icon;
                const active = bundleTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setBundleTab(tab.id)}
                    className={`relative flex items-center justify-center gap-1 rounded-xl py-2 text-xs font-medium transition ${
                      active
                        ? atmosphere === 'cafe'
                          ? 'text-[#FFFDF9]'
                          : atmosphere === 'aurora'
                            ? 'text-[#0B1B30]'
                            : atmosphere === 'market'
                              ? 'text-[#0F261E]'
                              : 'text-[#2B120C]'
                        : ui.chipInactiveClass
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="bundle-tab-pill"
                        transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                        className={`pointer-events-none absolute inset-0 rounded-xl ${ui.glassPillActive}`}
                      />
                    )}
                    <Icon className="relative z-10 h-3.5 w-3.5" />
                    <span className="relative z-10">{tab.label}</span>
                  </button>
                );
              })}
            </div>

            <section
              aria-label="周边礼包实时预览"
              className={`rounded-2xl border p-3 ${ui.surfaceCardClass}`}
            >
              <Suspense
                fallback={
                  <div className={`py-16 text-center text-xs ${ui.mutedTextClass}`}>
                    正在加载周边预览…
                  </div>
                }
              >
                {bundleTab === 'redpacket' && (
                  <RedPacketPreview
                    state={state}
                    artworkUrl={artworkUrl}
                    atmosphere={atmosphere}
                    onSelectBadge={(redPacketBadge: RedPacketBadgeId) =>
                      setState((prev) => ({ ...prev, redPacketBadge }))
                    }
                    onSelectSticker={(uid) =>
                      setState((prev) => ({ ...prev, selectedStickerUid: uid }))
                    }
                    onMoveSticker={handleMoveSticker}
                    onRemoveSticker={handleRemoveSticker}
                  />
                )}

                {bundleTab === 'avatar' && (
                  <AvatarWallpaperPreview
                    state={state}
                    artworkUrl={artworkUrl}
                    atmosphere={atmosphere}
                    onSubModeChange={(avatarSubMode) =>
                      setState((prev) => ({ ...prev, avatarSubMode }))
                    }
                    onSelectFrame={(avatarFrame: AvatarFrameId) =>
                      setState((prev) => ({ ...prev, avatarFrame }))
                    }
                    onToggleCountdown={() =>
                      setState((prev) => ({
                        ...prev,
                        showWallpaperCountdown: !prev.showWallpaperCountdown,
                      }))
                    }
                    onSelectSticker={(uid) =>
                      setState((prev) => ({ ...prev, selectedStickerUid: uid }))
                    }
                    onMoveSticker={handleMoveSticker}
                    onRemoveSticker={handleRemoveSticker}
                  />
                )}

                {bundleTab === 'merch' && (
                  <MerchMockupPreview
                    state={state}
                    artworkUrl={artworkUrl}
                    atmosphere={atmosphere}
                    onSelectMerch={(merchType: MerchTypeId) =>
                      setState((prev) => ({ ...prev, merchType }))
                    }
                    onOrderMerch={(itemId) => openCustomOrder(itemId)}
                  />
                )}
              </Suspense>
            </section>

            {bundleTab === 'merch' ? (
              <div className="space-y-2">
                <button
                  type="button"
                  onClick={() =>
                    openCustomOrder(state.merchType === 'all' ? 'postcard' : state.merchType)
                  }
                  className={`flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl px-4 py-3 text-sm font-semibold transition hover:brightness-110 active:scale-[0.98] ${ui.ctaButtonClass}`}
                >
                  <Gift className="h-4 w-4" />
                  <span>把这张图印成实物 · ¥19.9 起</span>
                </button>
                <button
                  type="button"
                  disabled={exporting}
                  onClick={() => void handleExport('merch')}
                  className={`flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl border px-4 py-2.5 text-xs font-medium transition active:scale-[0.98] disabled:opacity-60 ${ui.glassPillInactive}`}
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>{exporting ? '正在合成高清图…' : '保存实拍周边预览图'}</span>
                </button>
              </div>
            ) : (
              <button
                type="button"
                disabled={exporting}
                onClick={() => void handleExport(bundleTab)}
                className={`flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl px-4 py-3 text-sm font-semibold transition hover:brightness-110 active:scale-[0.98] disabled:opacity-60 ${ui.ctaButtonClass}`}
              >
                <Download className="h-4 w-4" />
                {exporting ? '正在合成高清图…' : bundleExportLabel}
              </button>
            )}
          </main>
        )}
      </div>

      {/* Floating Toast */}
      <AnimatePresence>
        {toastMessage && (
          <motion.div
            initial={{ opacity: 0, y: -14, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.95 }}
            transition={{ type: 'spring', stiffness: 420, damping: 28 }}
            className="fixed left-1/2 top-14 z-50 flex max-w-[360px] -translate-x-1/2 items-center gap-2 rounded-full border border-[#D4AF6A]/50 bg-[#14202E]/95 px-4 py-2 text-xs text-[#F2F8FF] shadow-2xl"
          >
            <Check className="h-3.5 w-3.5 shrink-0 text-[#9CE6FF]" />
            <span>{toastMessage}</span>
          </motion.div>
        )}
      </AnimatePresence>

      <Suspense fallback={null}>
        <ExportModal
          result={exportResult}
          atmosphere={atmosphere}
          onClose={() => setExportResult(null)}
        />
      </Suspense>

      <SentCardsModal
        open={sentModalOpen}
        atmosphere={atmosphere}
        records={sentCards}
        onUpdateReceipt={(id, receipt) => {
          setSentCards(updateSentCardReceipt(id, receipt));
        }}
        onCopyText={async (text, label) => {
          try {
            await navigator.clipboard.writeText(text);
            showToast(label);
            return true;
          } catch {
            showToast('复制失败，请长按手动复制');
            return false;
          }
        }}
        onClose={() => setSentModalOpen(false)}
      />

      <CustomOrderModal
        open={customOrderOpen}
        atmosphere={atmosphere}
        artworkUrl={artworkUrl}
        filterId={state.filterId}
        initialItemId={customOrderItem}
        ensureCardId={ensureStudioOrderCardId}
        onToast={showToast}
        onClose={() => setCustomOrderOpen(false)}
      />
    </div>
  );
}

export default App;
