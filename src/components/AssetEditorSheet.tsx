import React, { useRef } from 'react';
import { motion } from 'motion/react';
import {
  Clock,
  ImagePlus,
  Music,
  RotateCw,
  Sparkles,
  Sticker,
  Trash2,
  Upload,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { getArtworksForOccasion } from '../data/artworks';
import { ATMOSPHERE_UI } from '../data/atmosphere';
import { FILTER_PRESETS } from '../data/filters';
import { getOccasionPack } from '../data/occasions';
import { getStickersForOccasion } from '../data/stickers';
import { compressUploadedImage } from '../services/shareCodec';
import type {
  AtmosphereId,
  FilterId,
  MusicTrackId,
  OccasionId,
  StickerInstance,
  StudioState,
  TimeLockId,
} from '../types/studio';

export type AssetEditorSection = 'artwork' | 'filter' | 'sticker' | 'mood';

interface AssetEditorSheetProps {
  state: StudioState;
  atmosphere: AtmosphereId;
  occasionId?: OccasionId;
  activeSection: AssetEditorSection;
  onSectionChange: (section: AssetEditorSection) => void;
  onSelectPreset: (presetId: string) => void;
  onUploadPhoto: (dataUrl: string) => void;
  onSelectFilter: (filterId: FilterId) => void;
  onAddSticker: (presetId: string) => void;
  onUpdateSticker: (uid: string, patch: Partial<StickerInstance>) => void;
  onRemoveSticker: (uid: string) => void;
  onSelectMusic?: (track: MusicTrackId) => void;
  onSelectTimeLock?: (lock: TimeLockId) => void;
  onClose: () => void;
}

const MUSIC_OPTIONS_BY_OCCASION: Record<
  OccasionId,
  Array<{ id: MusicTrackId; label: string }>
> = {
  christmas: [
    { id: 'wish', label: '祝你圣诞快乐' },
    { id: 'jingle', label: '铃儿响叮当' },
    { id: 'silent', label: '平安夜' },
    { id: 'none', label: '静音' },
  ],
  newyear: [
    { id: 'spring', label: '喜庆迎春' },
    { id: 'newyear', label: '友谊地久天长' },
    { id: 'none', label: '静音' },
  ],
  birthday: [
    { id: 'birthday', label: '生日快乐' },
    { id: 'none', label: '静音' },
  ],
};

export const AssetEditorSheet: React.FC<AssetEditorSheetProps> = ({
  state,
  atmosphere,
  occasionId = 'christmas',
  activeSection,
  onSectionChange,
  onSelectPreset,
  onUploadPhoto,
  onSelectFilter,
  onAddSticker,
  onUpdateSticker,
  onRemoveSticker,
  onSelectMusic,
  onSelectTimeLock,
  onClose,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const ui = ATMOSPHERE_UI[atmosphere];
  const isLight = atmosphere === 'cafe' || atmosphere === 'birthday';
  const occasionArtworks = getArtworksForOccasion(occasionId);
  const occasionStickers = getStickersForOccasion(occasionId);
  const musicOptions = MUSIC_OPTIONS_BY_OCCASION[occasionId] ?? MUSIC_OPTIONS_BY_OCCASION.christmas;
  const timeLockOptions = getOccasionPack(occasionId).timeLocks;
  const activePillText = isLight
    ? 'text-[#FFFDF9]'
    : atmosphere === 'aurora'
      ? 'text-[#0B1B30]'
      : atmosphere === 'market'
        ? 'text-[#0F261E]'
        : atmosphere === 'newyear'
          ? 'text-[#3E090C]'
          : 'text-[#2B120C]';

  const selectedSticker =
    state.stickers.find((s) => s.uid === state.selectedStickerUid) ??
    state.stickers[state.stickers.length - 1] ??
    null;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      if (typeof reader.result === 'string') {
        const compressed = await compressUploadedImage(reader.result);
        onUploadPhoto(compressed);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  return (
    <div
      className={`rounded-2xl border p-2.5 shadow-2xl backdrop-blur-xl ${ui.drawerClass}`}
      onClick={(e) => e.stopPropagation()}
    >
      <div
        aria-hidden="true"
        className={`mx-auto mb-1.5 h-1 w-9 rounded-full ${
          isLight ? 'bg-black/15' : 'bg-white/25'
        }`}
      />
      {/* Compact single-row tab header */}
      <div className="mb-2 flex items-center justify-between gap-2">
        <div className="no-scrollbar flex gap-1 overflow-x-auto">
          {(
            [
              { id: 'artwork', label: '封面', icon: ImagePlus },
              { id: 'filter', label: '滤镜', icon: Sparkles },
              { id: 'sticker', label: `贴纸 (${state.stickers.length})`, icon: Sticker },
              { id: 'mood', label: '氛围', icon: Music },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const active = activeSection === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onSectionChange(tab.id)}
                className={`relative inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-medium transition ${
                  active ? activePillText : ui.chipInactiveClass
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="asset-editor-tab"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    className={`pointer-events-none absolute inset-0 rounded-full ${ui.glassPillActive}`}
                  />
                )}
                <Icon className="relative z-10 h-3 w-3" />
                <span className="relative z-10">{tab.label}</span>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="收起面板"
          className={`shrink-0 rounded-full border p-1 ${ui.iconBtnClass}`}
        >
          <X className="h-3.5 w-3.5" />
        </button>

        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={handleFileChange}
        />
      </div>

      {activeSection === 'artwork' && (
        <div className="space-y-1.5">
          <div className="no-scrollbar flex gap-2 overflow-x-auto pb-0.5 pr-2">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className={`flex h-16 w-14 shrink-0 flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed transition ${
                state.artworkSource === 'upload'
                  ? `${ui.accentBorderClass} ${ui.accentBadgeClass}`
                  : ui.surfaceCardClass
              }`}
            >
              <Upload className="h-4 w-4 opacity-80" />
              <span className="text-[10px] font-medium">传照片</span>
            </button>

            {occasionArtworks.map((art) => {
              const selected = state.artworkSource === 'preset' && state.presetId === art.id;
              return (
                <button
                  key={art.id}
                  type="button"
                  onClick={() => onSelectPreset(art.id)}
                  className={`group relative h-16 w-14 shrink-0 overflow-hidden rounded-xl border-2 text-left transition ${
                    selected
                      ? `${ui.accentBorderClass} ring-2 ring-current/25`
                      : 'border-white/15 opacity-90 hover:opacity-100'
                  }`}
                >
                  <img src={art.dataUrl} alt={art.title} className="h-full w-full object-cover" />
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 to-transparent px-1 py-0.5">
                    <div className="truncate text-[9px] font-semibold text-white">
                      {art.styleTag}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
          <p className={`truncate px-0.5 text-[10px] ${ui.mutedTextClass}`}>
            {state.artworkSource === 'upload'
              ? '照片版支持高清贺卡与周边导出；已上传照片将保留在你的当前制作中'
              : '切封面自动同步光影 · 传合照同样支持生成专属互动链接'}
          </p>
        </div>
      )}

      {activeSection === 'filter' && (
        <div className="no-scrollbar flex gap-2 overflow-x-auto pb-0.5 pr-2">
          {FILTER_PRESETS.map((filter) => {
            const active = state.filterId === filter.id;
            return (
              <button
                key={filter.id}
                type="button"
                onClick={() => onSelectFilter(filter.id)}
                className={`flex shrink-0 items-center gap-1.5 rounded-xl border px-2.5 py-1.5 transition ${
                  active ? `${ui.accentBorderClass} ${ui.accentBadgeClass}` : ui.surfaceCardClass
                }`}
              >
                <span
                  className="h-5 w-5 rounded-full border border-white/40 shadow-inner"
                  style={{ background: filter.swatchGradient }}
                />
                <span className="text-[11px] font-medium">{filter.name}</span>
              </button>
            );
          })}
        </div>
      )}

      {activeSection === 'sticker' && (
        <div className="space-y-1.5">
          <div className="no-scrollbar flex gap-1.5 overflow-x-auto pb-0.5 pr-2">
            {occasionStickers.map((sticker) => (
              <button
                key={sticker.id}
                type="button"
                onClick={() => onAddSticker(sticker.id)}
                className={`flex h-14 w-16 shrink-0 flex-col items-center justify-center gap-0.5 rounded-xl border p-1 transition active:scale-95 ${ui.surfaceCardClass}`}
              >
                <img src={sticker.dataUrl} alt={sticker.name} className="h-7 w-7 object-contain" />
                <span className={`w-full truncate text-center text-[9px] ${ui.subTextClass}`}>
                  {sticker.name}
                </span>
              </button>
            ))}
          </div>

          <div className="flex items-center justify-between gap-2 px-0.5 text-[10.5px]">
            <span className={ui.mutedTextClass}>
              {selectedSticker
                ? '已贴上封面，可在下方微调大小与角度'
                : '点上方贴纸装饰封面，选中后可缩放旋转'}
            </span>
            {selectedSticker && (
              <div className="flex shrink-0 items-center gap-1">
                <button
                  type="button"
                  aria-label="缩小贴纸"
                  onClick={() =>
                    onUpdateSticker(selectedSticker.uid, {
                      scale: Math.max(0.5, Math.round((selectedSticker.scale - 0.15) * 100) / 100),
                    })
                  }
                  className={`rounded-lg border p-1 ${ui.iconBtnClass}`}
                >
                  <ZoomOut className="h-3 w-3" />
                </button>
                <button
                  type="button"
                  aria-label="放大贴纸"
                  onClick={() =>
                    onUpdateSticker(selectedSticker.uid, {
                      scale: Math.min(2, Math.round((selectedSticker.scale + 0.15) * 100) / 100),
                    })
                  }
                  className={`rounded-lg border p-1 ${ui.iconBtnClass}`}
                >
                  <ZoomIn className="h-3 w-3" />
                </button>
                <button
                  type="button"
                  aria-label="旋转贴纸"
                  onClick={() =>
                    onUpdateSticker(selectedSticker.uid, {
                      rotation: ((selectedSticker.rotation + 15 + 45) % 90) - 45,
                    })
                  }
                  className={`rounded-lg border p-1 ${ui.iconBtnClass}`}
                >
                  <RotateCw className="h-3 w-3" />
                </button>
                <button
                  type="button"
                  aria-label="移除贴纸"
                  onClick={() => onRemoveSticker(selectedSticker.uid)}
                  className="rounded-lg bg-[#C83D38] p-1 text-white"
                >
                  <Trash2 className="h-3 w-3" />
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {activeSection === 'mood' && (
        <div className="space-y-2 px-0.5 py-0.5">
          <div className="space-y-1">
            <div className={`flex items-center gap-1 text-[10.5px] font-medium ${ui.mutedTextClass}`}>
              <Music className="h-3 w-3" />
              <span>八音盒曲目</span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {musicOptions.map((opt) => {
                const active = state.musicTrack === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onSelectMusic?.(opt.id)}
                    className={`cursor-pointer rounded-full border px-2.5 py-1 text-[11px] font-medium transition ${
                      active ? `${ui.accentBorderClass} ${ui.accentBadgeClass}` : ui.surfaceCardClass
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-1">
            <div className={`flex items-center gap-1 text-[10.5px] font-medium ${ui.mutedTextClass}`}>
              <Clock className="h-3 w-3" />
              <span>
                {occasionId === 'newyear'
                  ? '新年拆盒时间'
                  : occasionId === 'birthday'
                    ? '礼盒开启时间'
                    : '雾窗开启时间'}
              </span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {timeLockOptions.map((opt) => {
                const active = state.timeLock === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onSelectTimeLock?.(opt.id)}
                    className={`cursor-pointer rounded-full border px-2.5 py-1 text-[11px] font-medium transition ${
                      active ? `${ui.accentBorderClass} ${ui.accentBadgeClass}` : ui.surfaceCardClass
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
