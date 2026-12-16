import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { Check, Copy, Gift, Loader2, MessageCircle, Sparkles, X } from 'lucide-react';
import { ATMOSPHERE_UI } from '../data/atmosphere';
import { getFilterById } from '../data/filters';
import {
  getMerchCatalogItem,
  PHYSICAL_MERCH_CATALOG,
  type PhysicalMerchItemId,
} from '../data/merchCatalog';
import {
  fetchMerchConfig,
  logMerchInquiry,
  type MerchRuntimeConfig,
} from '../services/merchOrderService';
import type { AtmosphereId, FilterId } from '../types/studio';

interface CustomOrderModalProps {
  open: boolean;
  atmosphere: AtmosphereId;
  artworkUrl: string;
  filterId: FilterId;
  initialItemId?: PhysicalMerchItemId;
  existingCardId?: string | null;
  ensureCardId?: () => Promise<{ id: string; shareUrl: string } | null>;
  onToast: (msg: string) => void;
  onClose: () => void;
}

export const CustomOrderModal: React.FC<CustomOrderModalProps> = ({
  open,
  atmosphere,
  artworkUrl,
  filterId,
  initialItemId = 'postcard',
  existingCardId = null,
  ensureCardId,
  onToast,
  onClose,
}) => {
  const ui = ATMOSPHERE_UI[atmosphere];
  const cssFilter = getFilterById(filterId).cssFilter;

  const [selectedItemId, setSelectedItemId] = useState<PhysicalMerchItemId>(initialItemId);
  const [config, setConfig] = useState<MerchRuntimeConfig>({
    wechatId: '',
    qrUrl: '',
    serviceName: 'MerryBox 专属定制管家',
    deliveryNote: '支持 1 件起订 · 48 小时印制发货',
  });
  const [resolvedCard, setResolvedCard] = useState<{ id: string; shareUrl: string } | null>(null);
  const [generatingCode, setGeneratingCode] = useState(false);
  const [copiedOrder, setCopiedOrder] = useState(false);
  const [copiedWechat, setCopiedWechat] = useState(false);
  const [fallbackOrderText, setFallbackOrderText] = useState<string | null>(null);

  useEffect(() => {
    setSelectedItemId(initialItemId);
  }, [initialItemId]);

  useEffect(() => {
    if (!open) {
      setCopiedOrder(false);
      setCopiedWechat(false);
      setFallbackOrderText(null);
      return;
    }

    let cancelled = false;
    void fetchMerchConfig().then((cfg) => {
      if (!cancelled) setConfig(cfg);
    });

    if (existingCardId) {
      setResolvedCard({
        id: existingCardId,
        shareUrl: `${window.location.origin}/c/${existingCardId}`,
      });
      setGeneratingCode(false);
    } else if (ensureCardId) {
      setGeneratingCode(true);
      void ensureCardId()
        .then((res) => {
          if (!cancelled && res) setResolvedCard(res);
        })
        .finally(() => {
          if (!cancelled) setGeneratingCode(false);
        });
    }

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, existingCardId]);

  if (!open) return null;

  const sku = getMerchCatalogItem(selectedItemId);
  const orderCode = resolvedCard ? `MB-${resolvedCard.id}` : 'MB-LOCAL';
  const previewUrl = resolvedCard?.shareUrl || window.location.origin;

  const buildOrderPromptText = () =>
    [
      '你好，我想定制 MerryBox 专属实物：',
      `款式：${sku.title}（${sku.price}）`,
      `作品定制码：${orderCode}`,
      `作品预览：${previewUrl}`,
    ].join('\n');

  const handleCopyOrder = async () => {
    const orderText = buildOrderPromptText();
    void logMerchInquiry({
      cardId: resolvedCard?.id ?? null,
      itemId: sku.id,
      itemTitle: sku.title,
      priceLabel: sku.price,
    });
    try {
      await navigator.clipboard.writeText(orderText);
      setFallbackOrderText(null);
      setCopiedOrder(true);
      onToast('已复制定制口令，去微信发送给定制管家即可');
      window.setTimeout(() => setCopiedOrder(false), 2600);
    } catch {
      setFallbackOrderText(orderText);
      onToast('请长按下方口令框全选复制，发给微信');
    }
  };

  const handleCopyWechat = async () => {
    if (!config.wechatId) return;
    try {
      await navigator.clipboard.writeText(config.wechatId);
      setCopiedWechat(true);
      onToast(`已复制微信号 ${config.wechatId}`);
      window.setTimeout(() => setCopiedWechat(false), 2400);
    } catch {
      onToast(`请手动搜索添加微信：${config.wechatId}`);
    }
  };

  const hasWechatContact = Boolean(config.qrUrl || config.wechatId);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.94, y: 14 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 10 }}
        transition={{ type: 'spring', stiffness: 360, damping: 28 }}
        onClick={(e) => e.stopPropagation()}
        className={`flex max-h-[86dvh] w-full max-w-[392px] flex-col rounded-3xl border p-4 shadow-2xl backdrop-blur-xl ${ui.drawerClass}`}
      >
        <div className="mb-3 flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white/10">
              <Gift className={`h-4 w-4 ${ui.sealAccentTextClass}`} />
            </div>
            <div className="min-w-0">
              <h3 className={`font-serif-cn truncate text-base font-bold ${ui.headingClass}`}>
                把这份心意留成实物
              </h3>
              <p className={`truncate text-[11px] ${ui.mutedTextClass}`}>{config.serviceName}</p>
            </div>
          </div>

          <button
            type="button"
            aria-label="关闭定制弹窗"
            onClick={onClose}
            className={`shrink-0 rounded-full border p-1.5 transition active:scale-95 ${ui.iconBtnClass}`}
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="flex-1 space-y-3 overflow-y-auto overscroll-y-contain pr-0.5">
          {/* Selectable 4 SKU Grid Tabs */}
          <div className="grid grid-cols-2 gap-1.5">
            {PHYSICAL_MERCH_CATALOG.map((item) => {
              const active = item.id === selectedItemId;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSelectedItemId(item.id)}
                  className={`flex cursor-pointer items-center justify-between rounded-xl border px-2.5 py-2 text-left transition active:scale-[0.98] ${
                    active ? ui.chipActiveClass : `${ui.surfaceCardClass} opacity-85 hover:opacity-100`
                  }`}
                >
                  <span className="truncate text-xs font-semibold">{item.shortLabel}</span>
                  <span className="ml-1 shrink-0 text-xs font-bold">{item.price}</span>
                </button>
              );
            })}
          </div>

          {/* Live Artwork + Selected SKU Preview */}
          <div className={`flex items-center gap-3 rounded-2xl border p-3 ${ui.surfaceCardClass}`}>
            <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl border border-white/20 shadow-md">
              <img
                src={artworkUrl}
                alt="定制图案预览"
                style={{ filter: cssFilter }}
                className="h-full w-full object-cover"
              />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                <span className={`font-serif-cn truncate text-sm font-bold ${ui.headingClass}`}>
                  {sku.title}
                </span>
                <span
                  className={`shrink-0 rounded-full border px-1.5 py-0.5 text-[9.5px] font-medium ${ui.accentBadgeClass}`}
                >
                  {sku.badge}
                </span>
              </div>
              <p className={`mt-0.5 text-[11px] ${ui.subTextClass}`}>{sku.spec}</p>
              <p className={`mt-1 text-xs font-bold ${ui.sealAccentTextClass}`}>
                单件定制价 {sku.price}
              </p>
            </div>
          </div>

          {/* Prominent Custom Order Code Box */}
          <div className={`rounded-2xl border p-3 text-center ${ui.surfaceCardClass}`}>
            <p className={`text-[11px] ${ui.mutedTextClass}`}>专属作品定制码（印制原图已云端同步）</p>
            <div className="mt-1.5 flex items-center justify-center gap-2">
              {generatingCode ? (
                <span className={`inline-flex items-center gap-1.5 text-xs ${ui.subTextClass}`}>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  正在生成专属定制码…
                </span>
              ) : (
                <span
                  className={`font-display rounded-xl border border-dashed px-4 py-1 text-lg font-bold tracking-widest ${ui.accentBorderClass} ${ui.headingClass}`}
                >
                  {orderCode}
                </span>
              )}
            </div>

            <button
              type="button"
              disabled={generatingCode}
              onClick={() => void handleCopyOrder()}
              className={`mt-3 flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-full py-2.5 text-xs font-semibold transition hover:brightness-110 active:scale-[0.98] disabled:opacity-60 ${ui.ctaButtonClass}`}
            >
              {copiedOrder ? (
                <>
                  <Check className="h-3.5 w-3.5" />
                  <span>已复制定制口令 · 去微信发送</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  <span>复制定制口令（发给微信）</span>
                </>
              )}
            </button>

            {fallbackOrderText && (
              <div className="mt-2.5 text-left">
                <textarea
                  readOnly
                  rows={4}
                  value={fallbackOrderText}
                  onFocus={(e) => e.currentTarget.select()}
                  onClick={(e) => e.currentTarget.select()}
                  className={`w-full resize-none rounded-xl border px-2.5 py-2 text-[11px] leading-relaxed focus:outline-none ${ui.inputClass}`}
                />
                <p className={`mt-1 text-[10px] ${ui.mutedTextClass}`}>
                  轻点上方口令框全选复制，发给微信客服即可
                </p>
              </div>
            )}
          </div>

          {/* WeChat Fulfillment Section */}
          <div className={`rounded-2xl border p-3 ${ui.surfaceCardClass}`}>
            {hasWechatContact ? (
              <div className="flex items-center gap-3">
                {config.qrUrl && (
                  <div className="shrink-0 overflow-hidden rounded-xl bg-white p-1 shadow">
                    <img
                      src={config.qrUrl}
                      alt="定制客服微信二维码"
                      className="h-20 w-20 object-contain"
                    />
                  </div>
                )}
                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex items-center gap-1.5">
                    <MessageCircle className={`h-3.5 w-3.5 shrink-0 ${ui.sealAccentTextClass}`} />
                    <span className={`text-xs font-semibold ${ui.headingClass}`}>
                      {config.qrUrl ? '长按识别添加微信，发送上方定制码' : '添加微信发送定制码'}
                    </span>
                  </div>
                  {config.wechatId && (
                    <div className="flex items-center justify-between gap-2 rounded-xl bg-black/20 px-2.5 py-1.5">
                      <span className={`truncate text-xs font-medium ${ui.headingClass}`}>
                        微信号：{config.wechatId}
                      </span>
                      <button
                        type="button"
                        onClick={() => void handleCopyWechat()}
                        className={`shrink-0 cursor-pointer rounded-full px-2.5 py-0.5 text-[10.5px] font-semibold transition active:scale-95 ${ui.chipActiveClass}`}
                      >
                        {copiedWechat ? '已复制' : '复制微信号'}
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="space-y-1.5 text-xs">
                <div className="flex items-center gap-1.5 font-semibold">
                  <Sparkles className={`h-3.5 w-3.5 ${ui.sealAccentTextClass}`} />
                  <span className={ui.headingClass}>2 步完成定制下单</span>
                </div>
                <p className={`leading-relaxed text-[11px] ${ui.subTextClass}`}>
                  1. 点击上方「复制定制口令」保存作品编码与预览链接
                </p>
                <p className={`leading-relaxed text-[11px] ${ui.subTextClass}`}>
                  2. 添加定制微信发送口令，确认实拍效果图后 48 小时印制发货
                </p>
              </div>
            )}
          </div>
        </div>

        <p className={`mt-2.5 text-center text-[10.5px] ${ui.mutedTextClass}`}>
          {config.deliveryNote}
        </p>
      </motion.div>
    </div>
  );
};
