import React from 'react';
import { Download, Loader2, Sparkles } from 'lucide-react';
import { ATMOSPHERE_UI } from '../data/atmosphere';
import { getFilterById } from '../data/filters';
import type { AtmosphereId, FilterId, OccasionId } from '../types/studio';

export type GiftBoxMerchItem = 'redpacket' | 'wallpaper' | 'avatar';

interface GiftBoxMerchStripProps {
  artworkUrl: string;
  filterId: FilterId;
  atmosphere: AtmosphereId;
  occasionId?: OccasionId;
  mode: 'studio' | 'unbox';
  fromName?: string;
  exportingItem?: GiftBoxMerchItem | null;
  onSelectItem: (item: GiftBoxMerchItem) => void;
}

export const GiftBoxMerchStrip: React.FC<GiftBoxMerchStripProps> = ({
  artworkUrl,
  filterId,
  atmosphere,
  occasionId = 'christmas',
  mode,
  fromName,
  exportingItem = null,
  onSelectItem,
}) => {
  const ui = ATMOSPHERE_UI[atmosphere];
  const isLight = atmosphere === 'cafe' || atmosphere === 'birthday';
  const cssFilter = getFilterById(filterId).cssFilter;
  const senderLabel = fromName?.trim() || 'TA';
  const occasionLabel =
    occasionId === 'newyear' ? '羊年' : occasionId === 'birthday' ? '生日' : '圣诞';
  const merchItems: ReadonlyArray<{ id: GiftBoxMerchItem; label: string; tag: string }> = [
    { id: 'redpacket', label: '节日海报', tag: '朋友圈配图' },
    { id: 'wallpaper', label: '锁屏壁纸', tag: '9:16 高清' },
    {
      id: 'avatar',
      label: `${occasionLabel}头像`,
      tag: occasionId === 'newyear' ? '红金徽章' : occasionId === 'birthday' ? '星光头像' : '花环徽章',
    },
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

  return (
    <section
      aria-label={`同款${occasionLabel}周边小物`}
      className={`mx-auto w-full max-w-[388px] rounded-[22px] border p-3 backdrop-blur-xl ${ui.surfaceCardClass}`}
    >
      <div className="mb-2.5 flex items-center justify-between gap-2 px-0.5">
        <div className="flex items-center gap-1.5 min-w-0">
          <Sparkles className={`h-3.5 w-3.5 shrink-0 ${ui.sealAccentTextClass}`} />
          <p className={`truncate text-xs font-semibold tracking-wide ${ui.headingClass}`}>
            {mode === 'studio'
              ? `礼盒附赠 · 3 件同款${occasionLabel}壁纸头像`
              : `${senderLabel} 还打包了 3 件同款${occasionLabel}小物`}
          </p>
        </div>
        <span className={`shrink-0 text-[10.5px] opacity-80 ${ui.mutedTextClass}`}>
          {mode === 'studio' ? '点击预览/存图' : '点图直接保存'}
        </span>
      </div>

      <div className="grid grid-cols-3 gap-2">
        {merchItems.map((item) => {
          const isBusy = exportingItem === item.id;
          return (
            <button
              key={item.id}
              type="button"
              disabled={Boolean(exportingItem)}
              onClick={() => onSelectItem(item.id)}
              className={`group flex cursor-pointer flex-col items-center gap-1.5 rounded-2xl border p-2 text-center transition active:scale-95 disabled:opacity-65 ${
                isLight
                  ? 'border-[#C9A87C]/35 bg-[#FFF9F4]/88 hover:border-[#B68B56]/55 hover:bg-[#FFFDF9]'
                  : 'border-white/12 bg-black/18 hover:border-white/25 hover:bg-black/28'
              }`}
            >
              <div
                className={`relative flex h-[74px] w-full items-center justify-center overflow-hidden rounded-xl p-1 ${
                  isLight ? 'bg-[#F2E4DC]/70' : 'bg-black/22'
                }`}
              >
                {item.id === 'redpacket' && (
                  <div className="relative h-full aspect-[3/4] overflow-hidden rounded-lg border border-[#E6C57A]/70 shadow-md">
                    <img
                      src={artworkUrl}
                      alt="节日海报预览"
                      style={{ filter: cssFilter }}
                      className="h-full w-full object-cover"
                    />
                    <div
                      aria-hidden="true"
                      className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-[#7A1419]/85"
                    />
                    <div className="absolute inset-x-1 bottom-1 flex items-center justify-center">
                      <span className="flex h-4 w-4 items-center justify-center rounded-full bg-gradient-to-br from-[#FCE5A6] to-[#D19E42] text-[8px] font-bold text-[#6E1216] shadow">
                        {badgeChar}
                      </span>
                    </div>
                  </div>
                )}

                {item.id === 'wallpaper' && (
                  <div className="relative h-full aspect-[9/16] overflow-hidden rounded-[9px] border border-white/40 bg-black shadow-md">
                    <img
                      src={artworkUrl}
                      alt="锁屏壁纸预览"
                      style={{ filter: cssFilter }}
                      className="h-full w-full object-cover"
                    />
                    <div
                      aria-hidden="true"
                      className="absolute inset-0 bg-gradient-to-b from-black/45 via-transparent to-black/35"
                    />
                    <div className="absolute inset-x-0 top-1.5 text-center leading-none text-white/95 drop-shadow">
                      <p className="font-display text-[9px] font-semibold tracking-tight">{lockTime}</p>
                      <p className="mt-0.5 text-[5px] tracking-widest opacity-80">{lockDate}</p>
                    </div>
                  </div>
                )}

                {item.id === 'avatar' && (
                  <div className={`relative flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-tr ${avatarRingClass} p-[2.5px] shadow-md`}>
                    <div className="h-full w-full overflow-hidden rounded-full ring-1 ring-white/50">
                      <img
                        src={artworkUrl}
                        alt="节日头像预览"
                        style={{ filter: cssFilter }}
                        className="h-full w-full object-cover"
                      />
                    </div>
                    <span
                      aria-hidden="true"
                      className="absolute -right-0.5 -top-0.5 flex h-3.5 w-3.5 items-center justify-center rounded-full bg-[#B9282E] text-[7px] text-[#FFE8A3] shadow"
                    >
                      ✦
                    </span>
                  </div>
                )}

                <span
                  aria-hidden="true"
                  className="absolute bottom-1 right-1 flex h-4 w-4 items-center justify-center rounded-full bg-black/50 text-white/90 opacity-0 backdrop-blur-sm transition group-hover:opacity-100"
                >
                  {isBusy ? (
                    <Loader2 className="h-2.5 w-2.5 animate-spin" />
                  ) : (
                    <Download className="h-2.5 w-2.5" />
                  )}
                </span>
              </div>

              <div className="min-w-0">
                <p className={`text-[11px] font-semibold leading-tight ${ui.headingClass}`}>
                  {isBusy ? '生成中…' : item.label}
                </p>
                <p className={`mt-0.5 text-[9.5px] opacity-75 ${ui.mutedTextClass}`}>{item.tag}</p>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
};
