import React from 'react';
import { ATMOSPHERE_UI } from '../../data/atmosphere';
import type { AtmosphereId, MerchTypeId, StudioState } from '../../types/studio';
import { InteractiveCanvas } from '../InteractiveCanvas';

interface MerchMockupPreviewProps {
  state: StudioState;
  artworkUrl: string;
  atmosphere: AtmosphereId;
  onSelectMerch: (type: MerchTypeId) => void;
}

const MERCH_TABS: Array<{ id: MerchTypeId; label: string }> = [
  { id: 'all', label: '四宫格套装' },
  { id: 'mug', label: '陶瓷马克杯' },
  { id: 'tote', label: '棉麻帆布袋' },
  { id: 'keychain', label: '亚克力挂件' },
  { id: 'postcard', label: '棉卡明信片' },
];

export interface MockupSlotSpec {
  id: Exclude<MerchTypeId, 'all'>;
  title: string;
  tag: string;
  bgUrl: string;
  /** Print zone percentages inside the 1:1 studio photograph */
  slot: { leftPct: number; topPct: number; widthPct: number; heightPct: number; radiusPx: number };
  blendMultiply: boolean;
  glossOverlay?: boolean;
}

export const MOCKUP_SPECS: MockupSlotSpec[] = [
  {
    id: 'mug',
    title: '暖冬陶瓷马克杯',
    tag: 'CERAMIC MUG',
    bgUrl: '/mockups/mug.webp',
    slot: { leftPct: 28, topPct: 33, widthPct: 38, heightPct: 44, radiusPx: 8 },
    blendMultiply: true,
    glossOverlay: true,
  },
  {
    id: 'tote',
    title: '棉麻手提帆布袋',
    tag: 'CANVAS TOTE',
    bgUrl: '/mockups/tote.webp',
    slot: { leftPct: 33, topPct: 44, widthPct: 34, heightPct: 36, radiusPx: 6 },
    blendMultiply: true,
  },
  {
    id: 'keychain',
    title: '晶透亚克力挂件',
    tag: 'ACRYLIC CHARM',
    bgUrl: '/mockups/keychain.webp',
    slot: { leftPct: 37, topPct: 43, widthPct: 26, heightPct: 37, radiusPx: 14 },
    blendMultiply: false,
    glossOverlay: true,
  },
  {
    id: 'postcard',
    title: '棉卡明信片礼盒',
    tag: 'ART POSTCARD',
    bgUrl: '/mockups/postcard.webp',
    slot: { leftPct: 31.5, topPct: 22, widthPct: 37, heightPct: 56, radiusPx: 4 },
    blendMultiply: true,
  },
];

export const MerchMockupPreview: React.FC<MerchMockupPreviewProps> = ({
  state,
  artworkUrl,
  atmosphere,
  onSelectMerch,
}) => {
  const ui = ATMOSPHERE_UI[atmosphere];
  const renderStudioMockupCard = (spec: MockupSlotSpec, compact: boolean) => (
    <div
      key={spec.id}
      className="cotton-paper overflow-hidden rounded-2xl border border-[#DFD2BA] p-2 text-[#1E2421] shadow-lg"
    >
      <div className="relative aspect-square w-full overflow-hidden rounded-xl bg-[#EAE2D3]">
        <img
          src={spec.bgUrl}
          alt={spec.title}
          className="h-full w-full object-cover"
          draggable={false}
        />

        {/* Printed artwork composited onto the studio product photo */}
        <div
          style={{
            left: `${spec.slot.leftPct}%`,
            top: `${spec.slot.topPct}%`,
            width: `${spec.slot.widthPct}%`,
            height: `${spec.slot.heightPct}%`,
            borderRadius: `${compact ? Math.max(3, Math.round(spec.slot.radiusPx * 0.6)) : spec.slot.radiusPx}px`,
            mixBlendMode: spec.blendMultiply ? 'multiply' : 'normal',
            opacity: spec.blendMultiply ? 0.92 : 0.94,
          }}
          className="pointer-events-none absolute overflow-hidden"
        >
          <InteractiveCanvas
            artworkUrl={artworkUrl}
            filterId={state.filterId}
            stickers={state.stickers}
            className="h-full w-full"
          />
          {spec.glossOverlay && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-gradient-to-r from-black/10 via-white/25 to-black/10"
            />
          )}
        </div>
      </div>
      <div className={`px-1 ${compact ? 'pt-1.5 pb-0.5' : 'pt-2.5 pb-1'}`}>
        <div className={`font-serif-cn font-bold text-[#1E2421] ${compact ? 'text-[11.5px]' : 'text-sm'}`}>
          {spec.title}
        </div>
        <div className="text-[9.5px] font-semibold tracking-wider text-[#A8242C]">
          {spec.tag}
        </div>
      </div>
    </div>
  );

  return (
    <div className="space-y-3">
      <div className="no-scrollbar flex justify-start gap-1.5 overflow-x-auto pb-0.5 sm:justify-center">
        {MERCH_TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => onSelectMerch(tab.id)}
            className={`shrink-0 rounded-full px-3 py-1 text-[11px] font-medium transition ${
              state.merchType === tab.id ? ui.glassPillActive : ui.glassPillInactive
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {state.merchType === 'all' ? (
        <div className="mx-auto grid w-full max-w-[356px] grid-cols-2 gap-2.5">
          {MOCKUP_SPECS.map((spec) => renderStudioMockupCard(spec, true))}
        </div>
      ) : (
        <div className="mx-auto w-full max-w-[320px]">
          {MOCKUP_SPECS.filter((s) => s.id === state.merchType).map((spec) =>
            renderStudioMockupCard(spec, false)
          )}
        </div>
      )}

      <p className={`text-center text-[11px] ${ui.mutedTextClass}`}>
        实拍级棚拍材质合成，点击下方按钮生成四宫格套装海报
      </p>
    </div>
  );
};
