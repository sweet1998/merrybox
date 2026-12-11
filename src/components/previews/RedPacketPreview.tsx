import React, { useState } from 'react';
import { ATMOSPHERE_UI } from '../../data/atmosphere';
import type { AtmosphereId, RedPacketBadgeId, StudioState } from '../../types/studio';
import { InteractiveCanvas } from '../InteractiveCanvas';

interface RedPacketPreviewProps {
  state: StudioState;
  artworkUrl: string;
  atmosphere: AtmosphereId;
  onSelectBadge: (badge: RedPacketBadgeId) => void;
  onSelectSticker: (uid: string | null) => void;
  onMoveSticker: (uid: string, x: number, y: number) => void;
  onRemoveSticker: (uid: string) => void;
}

const BADGE_OPTIONS: Array<{ id: RedPacketBadgeId; label: string }> = [
  { id: 'gold-frame', label: '金箔边框' },
  { id: 'merry', label: '红金徽章' },
  { id: 'holly', label: '圣诞限定标' },
  { id: 'none', label: '纯净无字' },
];

function pickCompleteShortWish(raw: string): string {
  const cleaned = raw.trim();
  if (!cleaned) return '圣诞快乐，岁岁平安';
  const firstClause = cleaned.split(/[，。！？,.!?\n]/).find((part) => part.trim().length > 0)?.trim() || '';
  if (firstClause && firstClause.length <= 14) return firstClause;
  return '圣诞快乐，岁岁平安';
}

export const RedPacketPreview: React.FC<RedPacketPreviewProps> = ({
  state,
  artworkUrl,
  atmosphere,
  onSelectBadge,
  onSelectSticker,
  onMoveSticker,
  onRemoveSticker,
}) => {
  const [viewMode, setViewMode] = useState<'popup' | 'bubble'>('popup');
  const ui = ATMOSPHERE_UI[atmosphere];
  const sender = state.blessing.fromName.trim() || '圣诞魔法使者';
  const wish = pickCompleteShortWish(state.blessing.text);

  return (
    <div className="space-y-3">
      <div className="flex justify-center gap-1.5">
        <button
          type="button"
          onClick={() => setViewMode('popup')}
          className={`rounded-full px-3.5 py-1 text-xs font-medium transition ${
            viewMode === 'popup' ? ui.glassPillActive : ui.glassPillInactive
          }`}
        >
          拆红包弹窗
        </button>
        <button
          type="button"
          onClick={() => setViewMode('bubble')}
          className={`rounded-full px-3.5 py-1 text-xs font-medium transition ${
            viewMode === 'bubble' ? ui.glassPillActive : ui.glassPillInactive
          }`}
        >
          聊天气泡
        </button>
      </div>

      {viewMode === 'popup' ? (
        <div className="relative mx-auto aspect-[957/1278] w-full max-w-[295px] overflow-hidden rounded-[22px] bg-[#A8242C] shadow-[0_24px_60px_rgba(0,0,0,0.45)] ring-1 ring-[#D4AF6A]/45">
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

          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[42%] bg-gradient-to-t from-[#0F1814]/85 via-[#0F1814]/40 to-transparent" />

          {state.redPacketBadge === 'gold-frame' && (
            <div className="pointer-events-none absolute inset-3 rounded-2xl border-2 border-[#E8C98A]/85 ring-1 ring-inset ring-[#E8C98A]/45" />
          )}
          {state.redPacketBadge === 'merry' && (
            <div className="pointer-events-none absolute left-1/2 top-4 -translate-x-1/2 rounded-full border border-[#E8C98A] bg-[#A8242C]/90 px-4 py-1 text-[11px] font-bold tracking-widest text-[#FAF5EC] shadow">
              MERRY CHRISTMAS
            </div>
          )}
          {state.redPacketBadge === 'holly' && (
            <div className="pointer-events-none absolute left-1/2 top-4 -translate-x-1/2 rounded-full border border-[#D4AF6A] bg-[#0F2920]/80 px-3.5 py-1 text-[11px] font-semibold text-[#F5DFB0]">
              ✦ 圣诞限定封面 ✦
            </div>
          )}

          <div className="pointer-events-none absolute inset-x-0 bottom-4 flex flex-col items-center px-4 text-center text-[#FAF5EC]">
            <div className="flex items-center gap-1.5 text-xs font-medium text-[#FCE5B8]">
              <span className="flex h-4 w-4 items-center justify-center rounded-sm bg-[#D4AF6A] text-[10px] font-bold text-[#7D171E]">
                礼
              </span>
              <span>{sender} 发出的红包</span>
            </div>
            <p className="mt-1 max-w-full truncate text-sm font-semibold text-white">{wish}</p>
            <div className="mt-3 flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-b from-[#F5DA9A] to-[#D4A753] text-lg font-bold text-[#8A5A12] shadow-lg ring-2 ring-[#FFF3CE]/60">
              開
            </div>
          </div>
        </div>
      ) : (
        <div className="mx-auto w-full max-w-[330px] rounded-2xl border border-white/10 bg-[#EDEDED] p-4 text-[#191919] shadow-xl">
          <div className="mb-3 text-center text-[10px] text-neutral-500">模拟微信聊天效果 · 11:25</div>
          <div className="flex items-start gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-[#16382C] text-xs font-bold text-[#E8C98A]">
              友
            </div>
            <div className="w-[218px] overflow-hidden rounded-xl shadow-md">
              <div className="relative h-28 overflow-hidden bg-[#C7533B]">
                <img
                  src={artworkUrl}
                  alt="红包气泡预览"
                  className="h-full w-full object-cover opacity-90"
                />
                <div className="absolute inset-0 bg-gradient-to-r from-[#B8322C]/85 via-[#B8322C]/55 to-transparent" />
                <div className="absolute inset-0 flex items-center gap-2.5 px-3 text-white">
                  <div className="flex h-10 w-8 shrink-0 items-center justify-center rounded bg-[#E7BA68] text-xs font-bold text-[#8C1B22]">
                    ¥
                  </div>
                  <div className="min-w-0">
                    <div className="truncate text-[13px] font-semibold">{wish}</div>
                    <div className="text-[10px] text-white/85">圣诞限定封面</div>
                  </div>
                </div>
              </div>
              <div className="bg-white px-3 py-1.5 text-[10px] text-neutral-500">微信红包</div>
            </div>
          </div>
          <p className="mt-3 text-center text-[10px] text-neutral-500">
            提示：导出原图严格为 957×1278 纯净图片，不含“開”字按钮，可直接提交官方审核
          </p>
        </div>
      )}

      <div className="no-scrollbar flex justify-center gap-1.5 overflow-x-auto">
        {BADGE_OPTIONS.map((opt) => (
          <button
            key={opt.id}
            type="button"
            onClick={() => onSelectBadge(opt.id)}
            className={`shrink-0 rounded-full px-3 py-1 text-[11px] font-medium transition ${
              state.redPacketBadge === opt.id ? ui.chipActiveClass : ui.chipInactiveClass
            }`}
          >
            {opt.label}
          </button>
        ))}
      </div>
    </div>
  );
};
