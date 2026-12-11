import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { ChevronRight, Clock, Sparkles, Stamp } from 'lucide-react';
import { ATMOSPHERE_UI } from '../data/atmosphere';
import { getFilterById } from '../data/filters';
import type { AtmosphereId, FilterId } from '../types/studio';
import { primeMobileInteractiveMedia } from '../utils/mobileSensors';
import {
  playEnvelopeSlideSound,
  playHeavyWaxStampSound,
  playPageTurnSound,
  playWaxChargeTick,
} from '../utils/musicBox';

type UnboxChoreoPhase = 'sealed' | 'untying' | 'opening' | 'drawing' | 'receding';

interface LuxuryEnvelopeUnboxProps {
  mode: 'unbox' | 'sealing';
  atmosphere: AtmosphereId;
  artworkUrl?: string;
  filterId?: FilterId;
  toName: string;
  fromName: string;
  sealPhase?: 'idle' | 'inserting' | 'sealed' | 'sent';
  isLocked?: boolean;
  lockLabel?: string;
  remainingText?: string;
  isPreviewMode?: boolean;
  onBypassLock?: () => void;
  onStartMusic?: () => void;
  onUnbox?: (clientX?: number, clientY?: number) => void;
  onSealComplete?: () => void;
  onSendLetter?: () => void;
}

export const LuxuryEnvelopeUnbox: React.FC<LuxuryEnvelopeUnboxProps> = ({
  mode,
  atmosphere,
  artworkUrl,
  filterId = 'original',
  toName,
  fromName,
  sealPhase = 'idle',
  isLocked = false,
  lockLabel,
  remainingText,
  isPreviewMode = false,
  onBypassLock,
  onStartMusic,
  onUnbox,
  onSealComplete,
  onSendLetter,
}) => {
  const ui = ATMOSPHERE_UI[atmosphere];
  const posterSrc =
    atmosphere === 'aurora'
      ? '/envelopes/unbox-aurora-poster.jpg'
      : '/envelopes/unbox-warm-poster.jpg';
  const videoSlotUrl =
    atmosphere === 'aurora' ? '/envelopes/unbox-aurora.mp4' : '/envelopes/unbox-warm.mp4';
  const cssFilter = getFilterById(filterId).cssFilter;

  const cleanTo = toName.trim() || 'TA';
  const cleanFrom = fromName.trim();

  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });
  const [sliderRatio, setSliderRatio] = useState(0);
  const [sealBeat, setSealBeat] = useState<'wrapping' | 'stamped'>('wrapping');
  const [unboxPhase, setUnboxPhase] = useState<UnboxChoreoPhase>('sealed');
  const [liftY, setLiftY] = useState(0);
  const [hasVideoSlot, setHasVideoSlot] = useState(false);
  const [playingVideo, setPlayingVideo] = useState(false);

  const sliderTrackRef = useRef<HTMLDivElement>(null);
  const sliderDragRef = useRef(false);
  const unboxTimersRef = useRef<number[]>([]);
  const videoRef = useRef<HTMLVideoElement>(null);
  const videoAnchorRef = useRef<{ x?: number; y?: number }>({});
  const videoDrawingRef = useRef(false);
  const videoCompletedRef = useRef(false);
  const envDragRef = useRef<{ active: boolean; startX: number; startY: number; startTime: number }>({
    active: false,
    startX: 0,
    startY: 0,
    startTime: 0,
  });

  const onSealCompleteRef = useRef(onSealComplete);
  onSealCompleteRef.current = onSealComplete;
  const onUnboxRef = useRef(onUnbox);
  onUnboxRef.current = onUnbox;

  const clearChoreoTimers = () => {
    unboxTimersRef.current.forEach((id) => window.clearTimeout(id));
    unboxTimersRef.current = [];
  };

  useEffect(() => {
    return () => {
      clearChoreoTimers();
    };
  }, []);

  // Quietly detect optional drop-in AI-generated MP4 file in public/envelopes/
  useEffect(() => {
    if (mode !== 'unbox') {
      setHasVideoSlot(false);
      return;
    }
    const controller = new AbortController();
    fetch(videoSlotUrl, { method: 'HEAD', signal: controller.signal })
      .then((res) => {
        const ct = res.headers.get('content-type') || '';
        setHasVideoSlot(res.ok && ct.startsWith('video/'));
      })
      .catch((err) => {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        setHasVideoSlot(false);
      });
    return () => {
      controller.abort();
    };
  }, [mode, videoSlotUrl]);

  // Set iOS Safari & WeChat X5 inline-video attributes cleanly without fullscreen hijacking
  useEffect(() => {
    const el = videoRef.current;
    if (!el) return;
    el.setAttribute('webkit-playsinline', 'true');
    el.setAttribute('x5-playsinline', 'true');
  }, [hasVideoSlot]);

  // Cinematic 1.35s sealing sequence when mode === 'sealing'
  useEffect(() => {
    if (mode !== 'sealing' || sealPhase !== 'inserting') return;
    setSealBeat('wrapping');
    setLiftY(0);
    playEnvelopeSlideSound();
    const tickTimer = window.setTimeout(() => playWaxChargeTick(2), 520);
    const stampTimer = window.setTimeout(() => {
      setSealBeat('stamped');
      playHeavyWaxStampSound();
      try {
        if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
          navigator.vibrate([22, 40, 35]);
        }
      } catch {
        // Ignore safely
      }
      onSealCompleteRef.current?.();
    }, 1350);
    return () => {
      window.clearTimeout(tickTimer);
      window.clearTimeout(stampTimer);
    };
  }, [mode, sealPhase]);

  const startNativeFallbackChoreography = (clientX?: number, clientY?: number) => {
    if (videoCompletedRef.current) return;
    videoCompletedRef.current = true;
    clearChoreoTimers();
    setPlayingVideo(false);
    setUnboxPhase('opening');
    playWaxChargeTick(2);

    const t1 = window.setTimeout(() => {
      setUnboxPhase('drawing');
      playPageTurnSound();
    }, 520);

    const t2 = window.setTimeout(() => {
      setUnboxPhase('receding');
    }, 1050);

    const t3 = window.setTimeout(() => {
      onUnboxRef.current?.(clientX, clientY);
    }, 1480);

    unboxTimersRef.current = [t1, t2, t3];
  };

  const finishVideoUnbox = () => {
    if (videoCompletedRef.current) return;
    videoCompletedRef.current = true;
    clearChoreoTimers();
    if (!videoDrawingRef.current) {
      videoDrawingRef.current = true;
      setUnboxPhase('drawing');
      playPageTurnSound();
    }
    const tRecede = window.setTimeout(() => {
      setUnboxPhase('receding');
    }, 80);
    const tDone = window.setTimeout(() => {
      onUnboxRef.current?.(videoAnchorRef.current.x, videoAnchorRef.current.y);
    }, 400);
    unboxTimersRef.current = [tRecede, tDone];
  };

  const beginPhysicalUnbox = (clientX?: number, clientY?: number) => {
    if (isLocked || mode !== 'unbox' || unboxPhase !== 'sealed') return;
    primeMobileInteractiveMedia();
    onStartMusic?.();
    playEnvelopeSlideSound();
    videoAnchorRef.current = { x: clientX, y: clientY };
    videoDrawingRef.current = false;
    videoCompletedRef.current = false;

    try {
      if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
        navigator.vibrate(18);
      }
    } catch {
      // Ignore safely
    }

    if (hasVideoSlot && videoRef.current) {
      clearChoreoTimers();
      setUnboxPhase('untying');
      setPlayingVideo(true);

      // 7.5s safety guard so the user can never stall on slow mobile networks
      const safetyTimer = window.setTimeout(() => {
        startNativeFallbackChoreography(clientX, clientY);
      }, 7500);
      unboxTimersRef.current = [safetyTimer];

      try {
        videoRef.current.currentTime = 0;
        const playPromise = videoRef.current.play();
        if (playPromise && typeof playPromise.catch === 'function') {
          playPromise.catch(() => {
            startNativeFallbackChoreography(clientX, clientY);
          });
        }
      } catch {
        startNativeFallbackChoreography(clientX, clientY);
      }
      return;
    }

    startNativeFallbackChoreography(clientX, clientY);
  };

  const handleVideoTimeUpdate = () => {
    const el = videoRef.current;
    if (!el || !playingVideo || videoDrawingRef.current) return;
    if (el.duration > 0.6 && el.duration - el.currentTime <= 0.45) {
      videoDrawingRef.current = true;
      setUnboxPhase('drawing');
      playPageTurnSound();
    }
  };

  const handleCardPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (unboxPhase !== 'sealed') return;
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / Math.max(1, rect.width) - 0.5) * 2;
    const ny = ((e.clientY - rect.top) / Math.max(1, rect.height) - 0.5) * 2;
    setTilt({ rx: -ny * 5.2, ry: nx * 6.2 });
  };

  // Ribbon slider gesture handlers
  const handleSliderDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (isLocked || unboxPhase !== 'sealed') return;
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    sliderDragRef.current = true;
    primeMobileInteractiveMedia();
    playWaxChargeTick(1);
  };

  const handleSliderMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!sliderDragRef.current || !sliderTrackRef.current || unboxPhase !== 'sealed') return;
    const rect = sliderTrackRef.current.getBoundingClientRect();
    const usable = Math.max(1, rect.width - 48);
    const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left - 24) / usable));
    setSliderRatio(ratio);
    if (ratio >= 0.68) {
      sliderDragRef.current = false;
      setSliderRatio(1);
      beginPhysicalUnbox(e.clientX, e.clientY);
    }
  };

  const handleSliderUp = () => {
    if (!sliderDragRef.current) return;
    sliderDragRef.current = false;
    if (sliderRatio < 0.68) setSliderRatio(0);
  };

  // Sealing upward swipe/tap handlers
  const handleEnvDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (mode === 'sealing' && sealPhase === 'sealed') {
      envDragRef.current = {
        active: true,
        startX: e.clientX,
        startY: e.clientY,
        startTime: performance.now(),
      };
    }
  };

  const handleEnvMove = (e: React.PointerEvent<HTMLDivElement>) => {
    handleCardPointerMove(e);
    if (mode === 'sealing' && sealPhase === 'sealed' && envDragRef.current.active) {
      const dy = e.clientY - envDragRef.current.startY;
      setLiftY(dy < 0 ? Math.max(-110, dy * 0.75) : 0);
    }
  };

  const handleEnvUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (mode !== 'sealing' || sealPhase !== 'sealed' || !envDragRef.current.active) return;
    const dx = e.clientX - envDragRef.current.startX;
    const dy = e.clientY - envDragRef.current.startY;
    const dt = performance.now() - envDragRef.current.startTime;
    envDragRef.current.active = false;

    const isSwipeUp = dy <= -44;
    const isCleanTap = Math.abs(dx) < 12 && Math.abs(dy) < 12 && dt < 340;
    if (isSwipeUp || isCleanTap) {
      onSendLetter?.();
    } else {
      setLiftY(0);
    }
  };

  if (mode === 'sealing' && sealPhase === 'sent') {
    return null;
  }

  const lidOpen =
    !playingVideo &&
    (unboxPhase === 'opening' || unboxPhase === 'drawing' || unboxPhase === 'receding');
  const cardDrawn = unboxPhase === 'drawing' || unboxPhase === 'receding';
  const boxReceding = unboxPhase === 'receding';
  const isSealingWrapping = mode === 'sealing' && sealPhase === 'inserting' && sealBeat === 'wrapping';

  const statusText =
    unboxPhase === 'untying'
      ? '正在轻解真丝蝴蝶结…'
      : unboxPhase === 'opening'
        ? '打开丝绒礼盒…'
        : unboxPhase === 'drawing' || unboxPhase === 'receding'
          ? '抽出你的圣诞贺卡…'
          : null;

  return (
    <div className="flex w-full flex-col items-center justify-center gap-3">
      {/* Title Banner Above Velvet Box (Gently fades as box recedes) */}
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: boxReceding ? 0 : 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="text-center"
      >
        <p
          className={`text-[10.5px] font-semibold tracking-[0.28em] uppercase opacity-75 ${ui.mutedTextClass}`}
        >
          {mode === 'unbox' ? 'Merry Christmas 2026' : 'Winter Velvet Keepsake'}
        </p>
        <h1 className={`font-serif-cn mt-1 text-xl font-bold tracking-wide ${ui.headingClass}`}>
          {mode === 'unbox'
            ? cleanFrom
              ? `来自 ${cleanFrom} 的冬日礼盒`
              : '你收到一份圣诞冬日礼盒'
            : `为 ${cleanTo} 系上高定丝绒礼盒`}
        </h1>
        {mode === 'unbox' && toName.trim() && (
          <p className={`mt-0.5 text-xs ${ui.subTextClass}`}>致 {cleanTo}</p>
        )}
      </motion.div>

      {/* Center Stage: Photorealistic Silk-Bow Velvet Box + MP4 Slot + Emerging Card */}
      <div className="relative flex w-full max-w-[330px] items-center justify-center">
        {/* Receding Velvet Gift Box Container */}
        <motion.div
          initial={{ opacity: 0, scale: 0.92, y: 16 }}
          animate={{
            opacity: boxReceding ? 0 : 1,
            scale: isSealingWrapping ? 0.96 : boxReceding ? 0.88 : 1,
            y: boxReceding ? 92 : liftY,
            rotateX: unboxPhase === 'sealed' ? tilt.rx : 0,
            rotateY: unboxPhase === 'sealed' ? tilt.ry : 0,
          }}
          transition={{
            duration: boxReceding ? 0.36 : 0.42,
            ease: [0.22, 1, 0.36, 1],
          }}
          onPointerDown={handleEnvDown}
          onPointerMove={handleEnvMove}
          onPointerUp={handleEnvUp}
          onPointerCancel={() => {
            envDragRef.current.active = false;
            setLiftY(0);
          }}
          onPointerLeave={() => setTilt({ rx: 0, ry: 0 })}
          style={{ perspective: 1100, touchAction: mode === 'sealing' ? 'none' : 'pan-y' }}
          className={`relative aspect-[3/4] w-full overflow-hidden rounded-[28px] shadow-[0_32px_80px_rgba(4,8,18,0.68)] ring-1 ${
            atmosphere === 'aurora' ? 'ring-[#A8D4FF]/30' : 'ring-[#E8C988]/35'
          }`}
        >
          {/* Box Interior Candlelight Cavity revealed when native fallback lid swings open */}
          <div
            aria-hidden="true"
            style={{
              background:
                'radial-gradient(circle at 50% 38%, rgba(255,224,154,0.88) 0%, rgba(196,128,58,0.48) 42%, rgba(18,12,16,0.98) 82%)',
            }}
            className={`absolute inset-0 transition-opacity duration-500 ${
              lidOpen ? 'opacity-100' : 'opacity-0'
            }`}
          />

          {/* Hinged Photorealistic Silk-Bow Velvet Box Cover (exact Frame-0 visual match) */}
          <motion.div
            initial={false}
            animate={{
              rotateX: lidOpen ? 78 : 0,
              y: lidOpen ? -28 : 0,
              opacity: lidOpen ? 0.14 : 1,
            }}
            transition={{ duration: 0.48, ease: [0.22, 1, 0.36, 1] }}
            style={{ transformOrigin: 'top center' }}
            className="absolute inset-0 overflow-hidden"
          >
            <img
              src={posterSrc}
              alt="高定真丝蝴蝶结丝绒圣诞礼盒"
              draggable={false}
              className="h-full w-full scale-[1.19] select-none object-cover"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-gradient-to-tr from-black/22 via-transparent to-white/10"
            />
          </motion.div>

          {/* Drop-in AI MP4 Video Slot (plays seamlessly from identical poster Frame 0) */}
          {mode === 'unbox' && hasVideoSlot && (
            <video
              ref={videoRef}
              src={videoSlotUrl}
              poster={posterSrc}
              playsInline
              muted
              preload="auto"
              onTimeUpdate={handleVideoTimeUpdate}
              onEnded={finishVideoUnbox}
              onError={() =>
                startNativeFallbackChoreography(videoAnchorRef.current.x, videoAnchorRef.current.y)
              }
              className={`absolute inset-0 z-10 h-full w-full scale-[1.19] object-cover transition-opacity duration-150 ${
                playingVideo ? 'opacity-100' : 'pointer-events-none opacity-0'
              }`}
            />
          )}

          {/* Center Interactive Silk Bow Tap Target */}
          {((mode === 'unbox' && !isLocked && unboxPhase === 'sealed') ||
            (mode === 'sealing' && sealPhase === 'sealed')) && (
            <button
              type="button"
              aria-label={mode === 'unbox' ? '轻点真丝蝴蝶结打开礼盒' : '轻点或上滑寄出礼信'}
              onClick={(e) => {
                if (mode === 'unbox') {
                  beginPhysicalUnbox(e.clientX, e.clientY);
                }
              }}
              className="group absolute left-1/2 top-[47%] z-20 flex h-24 w-24 -translate-x-1/2 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full focus:outline-none"
            >
              <span
                className={`absolute inset-3 animate-ping rounded-full opacity-28 ${
                  atmosphere === 'aurora' ? 'bg-[#B3DCFF]' : 'bg-[#FFE099]'
                }`}
              />
              <span
                className={`relative flex h-11 w-11 items-center justify-center rounded-full border backdrop-blur-sm transition group-hover:scale-110 group-active:scale-95 ${
                  atmosphere === 'aurora'
                    ? 'border-[#D4ECFF]/60 bg-[#0E1E36]/40 text-[#E6F4FF]'
                    : 'border-[#FFE5A3]/65 bg-[#3A140E]/40 text-[#FFE8B3]'
                }`}
              >
                {mode === 'unbox' ? <Sparkles className="h-4 w-4" /> : <Stamp className="h-4 w-4" />}
              </span>
            </button>
          )}

          {/* Embossed Name Plaque (smoothly hides once unboxing begins) */}
          <motion.div
            initial={false}
            animate={{ opacity: unboxPhase === 'sealed' ? 1 : 0 }}
            transition={{ duration: 0.25 }}
            className="pointer-events-none absolute inset-x-4 bottom-4 z-20 flex items-center justify-between rounded-2xl border border-white/15 bg-black/42 px-3.5 py-2 text-white backdrop-blur-md"
          >
            <div className="min-w-0">
              <p className="text-[9px] tracking-[0.2em] uppercase text-white/65">To Special</p>
              <p className="font-serif-cn truncate text-xs font-semibold text-white">{cleanTo}</p>
            </div>
            {cleanFrom && (
              <div className="text-right">
                <p className="text-[9px] tracking-[0.18em] uppercase text-white/65">From</p>
                <p className="font-serif-cn truncate text-xs font-medium text-white/90">
                  {cleanFrom}
                </p>
              </div>
            )}
          </motion.div>
        </motion.div>

        {/* Emerging Physical Christmas Card rising cleanly out of the velvet box */}
        {mode === 'unbox' && artworkUrl && (
          <motion.div
            aria-hidden="true"
            initial={false}
            animate={{
              opacity: cardDrawn ? 1 : 0,
              y: boxReceding ? -6 : cardDrawn ? -32 : 70,
              scale: boxReceding ? 1 : cardDrawn ? 0.94 : 0.82,
            }}
            transition={{ duration: 0.48, ease: [0.22, 1, 0.36, 1] }}
            className="pointer-events-none absolute z-20 aspect-[3/4] w-[262px] overflow-hidden rounded-[22px] bg-[#16283E] shadow-[0_26px_70px_rgba(4,8,18,0.72)] ring-1 ring-[#E8C988]/55"
          >
            <img
              src={artworkUrl}
              alt=""
              style={{ filter: cssFilter }}
              className="h-full w-full object-cover"
            />
            <div className="absolute inset-2 rounded-[16px] border border-[#FFE5A3]/40" />
            <div className="absolute inset-x-3 bottom-3 rounded-xl border border-white/15 bg-black/45 px-3 py-1.5 text-white backdrop-blur-md">
              <p className="font-display truncate text-xs italic text-[#FFF4DC]">For {cleanTo}</p>
            </div>
          </motion.div>
        )}
      </div>

      {/* Bottom Slider Track OR Calm Status Whisper During Choreography */}
      {mode === 'unbox' && (
        <div className="mt-1 flex w-full max-w-[310px] flex-col items-center gap-2">
          {isLocked ? (
            <div className="flex flex-col items-center gap-2 text-center">
              <div
                className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-xs backdrop-blur-md ${ui.glassPillInactive}`}
              >
                <Clock className="h-3.5 w-3.5" />
                <span>
                  {lockLabel} · <strong className="font-mono">{remainingText}</strong>
                </span>
              </div>
              {onBypassLock && (
                <button
                  type="button"
                  onClick={onBypassLock}
                  className={`cursor-pointer text-[11px] underline underline-offset-4 opacity-85 transition hover:opacity-100 ${ui.sealAccentTextClass}`}
                >
                  {isPreviewMode ? '提前体验拆封效果' : '迫不及待？点击提前解锁拆封'}
                </button>
              )}
            </div>
          ) : statusText ? (
            <p className={`flex h-12 items-center text-xs font-medium tracking-wider ${ui.sealAccentTextClass}`}>
              {statusText}
            </p>
          ) : (
            <div
              ref={sliderTrackRef}
              onPointerDown={handleSliderDown}
              onPointerMove={handleSliderMove}
              onPointerUp={handleSliderUp}
              onPointerCancel={handleSliderUp}
              style={{ touchAction: 'none' }}
              className={`relative flex h-12 w-full cursor-pointer items-center overflow-hidden rounded-full border p-1 shadow-xl backdrop-blur-xl ${ui.glassPillInactive}`}
            >
              <div
                className={`pointer-events-none absolute inset-y-0 left-0 opacity-35 transition-all duration-75 ${
                  atmosphere === 'aurora'
                    ? 'bg-gradient-to-r from-[#5EA8FF] to-[#B8E1FF]'
                    : 'bg-gradient-to-r from-[#D4AF6A] to-[#FFE8A6]'
                }`}
                style={{ width: `${Math.max(16, Math.round(sliderRatio * 100))}%` }}
              />

              <div
                className={`relative z-10 flex h-10 w-10 items-center justify-center rounded-full shadow-md transition-transform duration-75 ${ui.ctaButtonClass}`}
                style={{ transform: `translateX(${sliderRatio * 250}px)` }}
              >
                <ChevronRight className="h-4 w-4" />
              </div>

              <span
                className={`pointer-events-none absolute inset-0 flex items-center justify-center text-xs font-medium tracking-wide ${ui.sealAccentTextClass}`}
              >
                向右轻滑解开蝴蝶结 · 打开礼盒
              </span>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
