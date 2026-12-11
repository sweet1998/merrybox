import React from 'react';
import { ATMOSPHERE_UI } from '../../data/atmosphere';
import type { AtmosphereId, AvatarFrameId, StudioState } from '../../types/studio';
import { InteractiveCanvas } from '../InteractiveCanvas';

interface AvatarWallpaperPreviewProps {
  state: StudioState;
  artworkUrl: string;
  atmosphere: AtmosphereId;
  onSubModeChange: (mode: 'avatar' | 'wallpaper') => void;
  onSelectFrame: (frame: AvatarFrameId) => void;
  onToggleCountdown: () => void;
  onSelectSticker: (uid: string | null) => void;
  onMoveSticker: (uid: string, x: number, y: number) => void;
  onRemoveSticker: (uid: string) => void;
}

const FRAME_OPTIONS: Array<{ id: AvatarFrameId; label: string }> = [
  { id: 'holly-wreath', label: '冬青花环' },
  { id: 'gold-snow', label: '金色星雪' },
  { id: 'santa-corner', label: '圣诞角标' },
  { id: 'knit-warm', label: '毛线红框' },
  { id: 'none', label: '无边框' },
];

export const AvatarWallpaperPreview: React.FC<AvatarWallpaperPreviewProps> = ({
  state,
  artworkUrl,
  atmosphere,
  onSubModeChange,
  onSelectFrame,
  onToggleCountdown,
  onSelectSticker,
  onMoveSticker,
  onRemoveSticker,
}) => {
  const ui = ATMOSPHERE_UI[atmosphere];
  const lockscreenBg =
    atmosphere === 'aurora'
      ? 'from-[#0A172B] via-[#122D4A] to-[#081220]'
      : atmosphere === 'cafe'
        ? 'from-[#FBF3E4] via-[#F4E3C9] to-[#EAD2B0]'
        : atmosphere === 'velvet'
          ? 'from-[#221015] via-[#31161E] to-[#14090C]'
          : 'from-[#0C2119] via-[#133126] to-[#091A13]';
  const lockscreenInk = atmosphere === 'cafe' ? 'text-[#3B2618]' : 'text-[#FAF5EC]';
  const lockscreenSubInk = atmosphere === 'cafe' ? 'text-[#8C422E]' : 'text-[#E8C98A]/85';
  const renderFrameOverlay = () => {
    if (state.avatarFrame === 'holly-wreath') {
      return (
        <div className="pointer-events-none absolute inset-0 rounded-full border-[10px] border-[#1D5E44] ring-2 ring-inset ring-[#D4AF6A]" />
      );
    }
    if (state.avatarFrame === 'gold-snow') {
      return (
        <div className="pointer-events-none absolute inset-0 rounded-full border-[6px] border-[#E8C98A] ring-2 ring-inset ring-[#A8242C]" />
      );
    }
    if (state.avatarFrame === 'santa-corner') {
      return (
        <div
          className="pointer-events-none absolute right-0 top-0 h-16 w-16 bg-[#A8242C]"
          style={{ clipPath: 'polygon(0 0, 100% 0, 100% 100%)' }}
        >
          <span className="font-serif-cn absolute right-1 top-3 rotate-45 text-[9px] font-bold text-[#FAF5EC]">
            2026
          </span>
        </div>
      );
    }
    if (state.avatarFrame === 'knit-warm') {
      return (
        <div className="pointer-events-none absolute inset-0 rounded-3xl border-[8px] border-[#A8242C] ring-2 ring-inset ring-dashed ring-[#FAF5EC]" />
      );
    }
    return null;
  };

  return (
    <div className="space-y-3">
      <div className="flex justify-center gap-2">
        <button
          type="button"
          onClick={() => onSubModeChange('avatar')}
          className={`rounded-full px-4 py-1 text-xs font-medium transition ${
            state.avatarSubMode === 'avatar' ? ui.glassPillActive : ui.glassPillInactive
          }`}
        >
          圣诞头像 (1:1)
        </button>
        <button
          type="button"
          onClick={() => onSubModeChange('wallpaper')}
          className={`rounded-full px-4 py-1 text-xs font-medium transition ${
            state.avatarSubMode === 'wallpaper' ? ui.glassPillActive : ui.glassPillInactive
          }`}
        >
          锁屏壁纸 (9:16)
        </button>
      </div>

      {state.avatarSubMode === 'avatar' ? (
        <div className="space-y-3.5">
          <div className="flex items-center justify-center gap-5 py-2">
            {/* Square/Rounded WeChat avatar preview */}
            <div className="flex flex-col items-center gap-1.5">
              <div className="relative h-36 w-36 overflow-hidden rounded-3xl bg-[#102920] shadow-2xl ring-2 ring-[#D4AF6A]/45">
                <InteractiveCanvas
                  artworkUrl={artworkUrl}
                  filterId={state.filterId}
                  stickers={state.stickers}
                  selectedStickerUid={state.selectedStickerUid}
                  interactive
                  onSelectSticker={onSelectSticker}
                  onMoveSticker={onMoveSticker}
                  onRemoveSticker={onRemoveSticker}
                  className="h-full w-full"
                />
                {renderFrameOverlay()}
              </div>
              <span className={`text-[11px] ${ui.subTextClass}`}>方图编辑区 (1080×1080)</span>
            </div>

            {/* Circle Xiaohongshu / Moments preview */}
            <div className="flex flex-col items-center gap-1.5">
              <div className="relative h-24 w-24 overflow-hidden rounded-full bg-[#102920] shadow-xl ring-2 ring-[#D4AF6A]/50">
                <InteractiveCanvas
                  artworkUrl={artworkUrl}
                  filterId={state.filterId}
                  stickers={state.stickers}
                  className="h-full w-full"
                />
                {renderFrameOverlay()}
              </div>
              <span className={`text-[11px] ${ui.subTextClass}`}>圆形头像效果</span>
            </div>
          </div>

          <div className="flex flex-wrap justify-center gap-1.5">
            {FRAME_OPTIONS.map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => onSelectFrame(f.id)}
                className={`shrink-0 rounded-full px-3 py-1 text-[11px] font-medium transition ${
                  state.avatarFrame === f.id ? ui.chipActiveClass : ui.chipInactiveClass
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>
      ) : (
        <div className="space-y-2.5">
          <div
            className={`relative mx-auto aspect-[9/16] w-full max-w-[235px] overflow-hidden rounded-[28px] border-[3px] border-[#D4AF6A]/45 bg-gradient-to-b p-3 shadow-2xl ${lockscreenBg}`}
          >
            {/* Simulated lockscreen clock */}
            <div className="mt-2 text-center">
              <p className={`text-[10px] tracking-widest ${lockscreenSubInk}`}>12月25日 星期五</p>
              <p className={`font-display text-4xl font-semibold tracking-tight ${lockscreenInk}`}>
                09:41
              </p>
            </div>

            <div className="mt-3 rounded-2xl bg-[#FAF5EC] p-1.5 shadow-xl">
              <InteractiveCanvas
                artworkUrl={artworkUrl}
                filterId={state.filterId}
                stickers={state.stickers}
                selectedStickerUid={state.selectedStickerUid}
                interactive
                onSelectSticker={onSelectSticker}
                onMoveSticker={onMoveSticker}
                onRemoveSticker={onRemoveSticker}
                className="aspect-[4/4.4] w-full rounded-xl"
              />
            </div>

            {state.showWallpaperCountdown && (
              <div className="mt-3 text-center">
                <p className={`font-serif-cn text-[11px] font-semibold ${lockscreenSubInk}`}>
                  Merry Christmas 2026
                </p>
                <p className={`mt-0.5 line-clamp-2 px-3 text-[9px] leading-snug opacity-85 ${lockscreenInk}`}>
                  {state.blessing.text}
                </p>
              </div>
            )}
          </div>

          <div className="flex justify-center">
            <button
              type="button"
              onClick={onToggleCountdown}
              className={`rounded-full border px-3.5 py-1 text-[11px] transition ${
                state.showWallpaperCountdown ? ui.accentBadgeClass : ui.glassPillInactive
              }`}
            >
              {state.showWallpaperCountdown ? '已开启壁纸祝福字幕' : '已关闭壁纸祝福字幕'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
