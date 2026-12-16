import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { Check, Copy, MailOpen, PackageCheck, RefreshCw, Sparkles, X } from 'lucide-react';
import { ATMOSPHERE_UI } from '../data/atmosphere';
import { fetchCardStatus } from '../services/shareCodec';
import type { AtmosphereId, CardReceipt, SentCardRecord } from '../types/studio';

interface SentCardsModalProps {
  open: boolean;
  atmosphere: AtmosphereId;
  records: SentCardRecord[];
  standaloneMode?: boolean;
  onUpdateReceipt: (id: string, receipt: CardReceipt | null) => void;
  onCopyText: (text: string, label: string) => Promise<boolean> | void;
  onClose: () => void;
}

function formatTime(ts: number): string {
  const d = new Date(ts);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(d.getMonth() + 1)}/${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export const SentCardsModal: React.FC<SentCardsModalProps> = ({
  open,
  atmosphere,
  records,
  standaloneMode = false,
  onUpdateReceipt,
  onCopyText,
  onClose,
}) => {
  const ui = ATMOSPHERE_UI[atmosphere];
  const [refreshing, setRefreshing] = useState(false);

  const refreshAll = async () => {
    if (records.length === 0) return;
    setRefreshing(true);
    try {
      await Promise.all(
        records.map(async (item) => {
          const status = await fetchCardStatus(item.id, item.ownerToken);
          if (status) {
            onUpdateReceipt(item.id, status.receipt);
          }
        })
      );
    } finally {
      setRefreshing(false);
    }
  };

  useEffect(() => {
    if (open) {
      void refreshAll();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, records.length]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-sm"
      onClick={() => {
        if (!standaloneMode) onClose();
      }}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.94, y: 14 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 10 }}
        transition={{ type: 'spring', stiffness: 360, damping: 28 }}
        onClick={(e) => e.stopPropagation()}
        className={`flex max-h-[82dvh] w-full max-w-[392px] flex-col rounded-3xl border p-4 shadow-2xl backdrop-blur-xl ${ui.drawerClass}`}
      >
        <div className="mb-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white/10">
              <PackageCheck className={`h-4 w-4 ${ui.sealAccentTextClass}`} />
            </div>
            <div className="min-w-0">
              <h3 className={`font-serif-cn truncate text-base font-bold ${ui.headingClass}`}>
                {standaloneMode ? '礼盒拆封与领券回执' : '我寄出的礼盒'}
              </h3>
              <p className={`text-[11px] ${ui.mutedTextClass}`}>
                实时查看 TA 是否擦开雾窗与签收彩蛋券
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              aria-label="刷新状态"
              disabled={refreshing}
              onClick={() => void refreshAll()}
              className={`rounded-full border p-1.5 transition active:scale-95 disabled:opacity-50 ${ui.iconBtnClass}`}
            >
              <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
            </button>
            {!standaloneMode && (
              <button
                type="button"
                aria-label="关闭"
                onClick={onClose}
                className={`rounded-full border p-1.5 transition active:scale-95 ${ui.iconBtnClass}`}
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>

        <div className="flex-1 space-y-3 overflow-y-auto overscroll-y-contain pr-0.5">
          {records.length === 0 ? (
            <div className={`rounded-2xl border p-6 text-center text-xs ${ui.surfaceCardClass} ${ui.mutedTextClass}`}>
              还没有通过短链接寄出过礼盒，点击「送给 TA」即可追踪对方拆封动态。
            </div>
          ) : (
            records.map((item) => {
              const receipt = item.receipt;
              const opened = Boolean(receipt?.openedAt);
              const claimed = Boolean(receipt?.voucherClaimedAt);
              const trackUrl = `${window.location.origin}/c/${item.id}?track=${encodeURIComponent(item.ownerToken)}`;
              const displayTo = item.toName.trim() || '好友';

              return (
                <div
                  key={item.id}
                  className={`rounded-2xl border p-3.5 ${ui.surfaceCardClass}`}
                >
                  <div className="mb-2.5 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className={`font-serif-cn truncate text-sm font-bold ${ui.headingClass}`}>
                        写给 {displayTo}
                      </p>
                      <p className={`text-[10.5px] ${ui.mutedTextClass}`}>
                        编号 {item.id} · {formatTime(item.createdAt)}
                      </p>
                    </div>
                    <span
                      className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-medium ${
                        claimed
                          ? 'border-emerald-400/40 bg-emerald-500/15 text-emerald-300'
                          : opened
                            ? ui.accentBadgeClass
                            : `${ui.surfaceCardClass} ${ui.mutedTextClass}`
                      }`}
                    >
                      {claimed ? '已签收彩蛋' : opened ? '已擦窗读信' : '待拆封'}
                    </span>
                  </div>

                  {/* 3-Step Timeline */}
                  <div className="space-y-2 border-l border-dashed border-white/15 pl-3 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className={`inline-flex items-center gap-1.5 ${ui.subTextClass}`}>
                        <Check className={`h-3 w-3 ${ui.sealAccentTextClass}`} />
                        礼盒已寄出
                      </span>
                      <span className={`text-[10.5px] ${ui.mutedTextClass}`}>
                        {formatTime(item.createdAt)}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`inline-flex items-center gap-1.5 ${
                          opened ? ui.headingClass : ui.mutedTextClass
                        }`}
                      >
                        <MailOpen className={`h-3 w-3 ${opened ? ui.sealAccentTextClass : 'opacity-50'}`} />
                        {opened
                          ? `TA 已擦开雾窗读了你的信（${Math.max(1, receipt?.openCount ?? 1)} 次）`
                          : '等待 TA 拆封…'}
                      </span>
                      {receipt?.openedAt && (
                        <span className={`shrink-0 text-[10.5px] ${ui.mutedTextClass}`}>
                          {formatTime(receipt.openedAt)}
                        </span>
                      )}
                    </div>

                    {item.voucherTitle && (
                      <div className="space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className={`inline-flex items-center gap-1.5 ${
                              claimed ? ui.headingClass : ui.mutedTextClass
                            }`}
                          >
                            <Sparkles
                              className={`h-3 w-3 ${claimed ? 'text-amber-300' : 'opacity-50'}`}
                            />
                            {claimed ? `已收下「${item.voucherTitle}」` : `尚未撕开「${item.voucherTitle}」`}
                          </span>
                          {receipt?.voucherClaimedAt && (
                            <span className={`shrink-0 text-[10.5px] ${ui.mutedTextClass}`}>
                              {formatTime(receipt.voucherClaimedAt)}
                            </span>
                          )}
                        </div>
                        {claimed && (receipt?.reaction || receipt?.replyNote) && (
                          <div className="rounded-xl bg-black/20 px-2.5 py-1.5 text-[11px] leading-relaxed text-[#FFF3DA]">
                            {receipt.reaction && <span className="font-semibold">{receipt.reaction}</span>}
                            {receipt.reaction && receipt.replyNote && ' · '}
                            {receipt.replyNote && <span>“{receipt.replyNote}”</span>}
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  <div className="mt-3 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onCopyText(item.shareUrl, '已复制分享链接')}
                      className={`inline-flex flex-1 cursor-pointer items-center justify-center gap-1 rounded-full border py-1.5 text-[11px] font-medium transition active:scale-95 ${ui.glassPillInactive}`}
                    >
                      <Copy className="h-3 w-3" />
                      <span>复制分享链接</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onCopyText(trackUrl, '已复制追踪链接（仅自己查看）')}
                      className={`inline-flex flex-1 cursor-pointer items-center justify-center gap-1 rounded-full border py-1.5 text-[11px] font-medium transition active:scale-95 ${ui.glassPillInactive}`}
                    >
                      <PackageCheck className="h-3 w-3" />
                      <span>复制追踪链接</span>
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {standaloneMode && (
          <button
            type="button"
            onClick={onClose}
            className={`mt-3 w-full cursor-pointer rounded-full py-2.5 text-xs font-semibold transition hover:brightness-110 active:scale-95 ${ui.ctaButtonClass}`}
          >
            返回工坊写一封新礼盒
          </button>
        )}
      </motion.div>
    </div>
  );
};
