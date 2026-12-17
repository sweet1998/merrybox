import React, { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { getArtworksForOccasion } from '../../data/artworks';
import { ATMOSPHERE_UI } from '../../data/atmosphere';
import type { AtmosphereId, BlessingState, StudioState, VoucherState } from '../../types/studio';
import { playPageTurnSound } from '../../utils/musicBox';
import { FoldableHolidayCard } from '../FoldableHolidayCard';
import type { SealRitualPhase } from '../ThreeBookCard';

interface GreetingCardPreviewProps {
  state: StudioState;
  artworkUrl: string;
  atmosphere: AtmosphereId;
  isBookOpen: boolean;
  isEditingLetter: boolean;
  sealPhase: SealRitualPhase;
  generatingBlessing?: boolean;
  hideHint?: boolean;
  onBookOpenChange: (open: boolean) => void;
  onRequestEdit: () => void;
  onFinishEdit: () => void;
  onBlessingChange?: (patch: Partial<BlessingState>) => void;
  onVoucherChange?: (patch: Partial<VoucherState>) => void;
  onGenerateAI?: () => void;
  onOpenVisualEditor?: () => void;
  onSwitchPreset: (presetId: string) => void;
  onQuickUploadPhoto?: (dataUrl: string) => void;
  onRestorePresetArtwork?: () => void;
  onSealComplete?: () => void;
  onSendLetter?: () => void;
  onBookOpenStorm?: () => void;
}

export const GreetingCardPreview: React.FC<GreetingCardPreviewProps> = ({
  state,
  artworkUrl,
  atmosphere,
  isBookOpen,
  isEditingLetter,
  sealPhase,
  generatingBlessing = false,
  hideHint = false,
  onBookOpenChange,
  onRequestEdit,
  onFinishEdit,
  onBlessingChange,
  onVoucherChange,
  onGenerateAI,
  onOpenVisualEditor,
  onSwitchPreset,
  onQuickUploadPhoto,
  onRestorePresetArtwork,
  onBookOpenStorm,
}) => {
  const [hasInteracted, setHasInteracted] = useState(false);
  const ui = ATMOSPHERE_UI[atmosphere];
  const boxPosterUrl =
    state.occasionId === 'newyear'
      ? '/envelopes/box-newyear.jpg'
      : state.occasionId === 'birthday'
        ? '/envelopes/box-birthday.svg'
        : atmosphere === 'aurora'
          ? '/envelopes/unbox-aurora-poster.jpg'
          : '/envelopes/unbox-warm-poster.jpg';

  useEffect(() => {
    const img = new Image();
    img.src = boxPosterUrl;
    getArtworksForOccasion(state.occasionId).forEach((art) => {
      const preload = new Image();
      preload.src = art.dataUrl;
    });
  }, [boxPosterUrl, state.occasionId]);

  const stepPreset = (dir: -1 | 1) => {
    setHasInteracted(true);
    const list = getArtworksForOccasion(state.occasionId);
    const idx = list.findIndex((a) => a.id === state.presetId);
    const baseIdx = idx >= 0 ? idx : 0;
    const nextIdx = (baseIdx + dir + list.length) % list.length;
    onSwitchPreset(list[nextIdx].id);
  };

  if (sealPhase !== 'idle') {
    return null;
  }

  return (
    <div className="flex w-full flex-col items-center py-1">
      <div className="relative mx-auto flex w-full max-w-[388px] items-center justify-center">
        {!isBookOpen && (
          <button
            type="button"
            aria-label="上一款圣诞贺卡封面"
            onClick={() => stepPreset(-1)}
            className={`absolute -left-1 top-[266px] z-30 flex h-7 w-7 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border shadow-md backdrop-blur-md transition active:scale-90 ${ui.iconBtnClass}`}
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
        )}

        <FoldableHolidayCard
          isOpen={isBookOpen}
          atmosphere={atmosphere}
          occasionId={state.occasionId}
          artworkUrl={artworkUrl}
          filterId={state.filterId}
          stickers={state.stickers}
          toName={state.blessing.toName}
          fromName={state.blessing.fromName}
          blessingText={state.blessing.text}
          voucher={state.voucher}
          mode="studio"
          editable={isEditingLetter}
          blessing={state.blessing}
          generating={generatingBlessing}
          isCustomPhoto={state.artworkSource === 'upload'}
          onOpenCard={() => {
            setHasInteracted(true);
            playPageTurnSound();
            onBookOpenChange(true);
            onBookOpenStorm?.();
          }}
          onSwipePreset={stepPreset}
          onRequestEdit={onRequestEdit}
          onFinishEdit={onFinishEdit}
          onBlessingChange={onBlessingChange}
          onVoucherChange={onVoucherChange}
          onGenerateAI={onGenerateAI}
          onOpenVisualEditor={onOpenVisualEditor}
          onStepPreset={stepPreset}
          onQuickUploadPhoto={onQuickUploadPhoto}
          onRestorePresetArtwork={onRestorePresetArtwork}
        />

        {!isBookOpen && (
          <button
            type="button"
            aria-label="下一款圣诞贺卡封面"
            onClick={() => stepPreset(1)}
            className={`absolute -right-1 top-[266px] z-30 flex h-7 w-7 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border shadow-md backdrop-blur-md transition active:scale-90 ${ui.iconBtnClass}`}
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        )}

        <p
          aria-hidden={isBookOpen || hasInteracted || hideHint}
          className={`pointer-events-none absolute inset-x-0 top-[414px] text-center text-[11px] tracking-wide transition-opacity duration-300 ${
            ui.mutedTextClass
          } ${isBookOpen || hasInteracted || hideHint ? 'opacity-0' : 'opacity-80'}`}
        >
          轻点封面翻开 · 装扮可传合照与选曲
        </p>
      </div>
    </div>
  );
};
