import React from 'react';
import { Gift, Loader2, RefreshCw, Sparkles, Stamp, X } from 'lucide-react';
import { pickCuratedBlessing, VOUCHER_PRESETS } from '../data/blessings';
import type { AtmosphereId, BlessingState, RecipientType, VoucherState } from '../types/studio';

interface BlessingPanelProps {
  blessing: BlessingState;
  voucher: VoucherState;
  atmosphere: AtmosphereId;
  generating: boolean;
  onChange: (patch: Partial<BlessingState>) => void;
  onVoucherChange: (patch: Partial<VoucherState>) => void;
  onGenerateAI: () => void;
  onDone?: () => void;
  onSealNow?: () => void;
}

const SIMPLE_RECIPIENTS: Array<{ id: RecipientType; label: string }> = [
  { id: 'lover', label: '致恋人' },
  { id: 'friend', label: '致挚友' },
  { id: 'family', label: '致家人' },
];

export const BlessingPanel: React.FC<BlessingPanelProps> = ({
  blessing,
  voucher,
  atmosphere,
  generating,
  onChange,
  onVoucherChange,
  onGenerateAI,
  onDone,
  onSealNow,
}) => {
  const accentText = atmosphere === 'aurora' ? 'text-[#244B78]' : 'text-[#9E2E2B]';
  const accentRing = atmosphere === 'aurora' ? 'border-[#3B7DD8]/45 bg-[#3B7DD8]/10' : 'border-[#A8242C]/40 bg-[#A8242C]/8';

  const handleQuickRecipient = (recipientType: RecipientType) => {
    const nextText = pickCuratedBlessing(recipientType, blessing.tone, blessing.toName);
    onChange({ recipientType, text: nextText, source: 'curated' });
  };

  const cycleVoucherPreset = () => {
    const idx = VOUCHER_PRESETS.findIndex((p) => p.title === voucher.title);
    const next = VOUCHER_PRESETS[(idx + 1 + VOUCHER_PRESETS.length) % VOUCHER_PRESETS.length];
    onVoucherChange({ enabled: true, title: next.title, detail: next.detail });
  };

  return (
    <div
      className="cotton-paper relative w-full max-w-[368px] rounded-[26px] border border-[#DFD1B8] p-5 text-[#1E2421] shadow-[0_28px_72px_rgba(12,10,8,0.52)]"
      onClick={(e) => e.stopPropagation()}
    >
      {/* Top Paper Salutation & Close */}
      <div className="flex items-center justify-between gap-2 border-b border-[#D4AF6A]/45 pb-2.5">
        <label className={`font-display flex min-w-0 flex-1 items-baseline gap-1.5 text-xl font-bold italic ${accentText}`}>
          <span className="shrink-0">Dear</span>
          <input
            type="text"
            maxLength={14}
            value={blessing.toName}
            onChange={(e) => onChange({ toName: e.target.value })}
            placeholder="TA 的名字"
            className={`font-serif-cn min-w-0 flex-1 border-b border-dashed border-[#B89A6C]/55 bg-transparent pb-0.5 text-base font-semibold not-italic focus:border-solid focus:outline-none ${accentText} placeholder:text-[#9D8B76]/75`}
          />
        </label>

        <div className="flex shrink-0 items-center gap-1.5">
          <span className={`rounded-full px-2 py-0.5 font-serif-cn text-[10px] font-semibold ${accentRing} ${accentText}`}>
            2026.12.25
          </span>
          {onDone && (
            <button
              type="button"
              onClick={onDone}
              aria-label="收起信笺"
              className="rounded-full bg-black/6 p-1 text-[#6A5A48] hover:bg-black/12"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {/* Subtle Mood / Recipient Ink Chips */}
      <div className="mt-2.5 flex items-center justify-between gap-2">
        <div className="flex gap-1.5">
          {SIMPLE_RECIPIENTS.map((opt) => {
            const active = blessing.recipientType === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => handleQuickRecipient(opt.id)}
                className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium transition ${
                  active
                    ? `${accentRing} ${accentText} font-semibold`
                    : 'border-[#D9CBB2] bg-white/55 text-[#6D5E4C] hover:bg-white'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          disabled={generating}
          onClick={onGenerateAI}
          className="inline-flex items-center gap-1 rounded-full border border-[#D4AF6A]/65 bg-gradient-to-r from-[#F3DFB0] to-[#E6C37C] px-2.5 py-0.5 text-[11px] font-semibold text-[#472B08] shadow-xs transition hover:brightness-105 active:scale-95 disabled:opacity-60"
        >
          {generating ? <Loader2 className="h-3 w-3 animate-spin" /> : <Sparkles className="h-3 w-3" />}
          {generating ? '写信中…' : 'AI 换一句'}
        </button>
      </div>

      {/* Direct In-Place Cotton Paper Letter Writing Area */}
      <textarea
        rows={4}
        maxLength={110}
        value={blessing.text}
        onChange={(e) => onChange({ text: e.target.value, source: 'custom' })}
        placeholder="在棉纸上写下这一季最想对 TA 说的话…"
        className="font-serif-cn mt-2.5 w-full resize-none rounded-xl bg-white/40 px-2.5 py-2 text-[13.5px] leading-relaxed text-[#222825] placeholder:text-[#9D8B76] focus:bg-white/65 focus:outline-none"
      />

      {/* Signature Row Right on Stationery */}
      <div className="mt-1 flex items-center justify-end gap-1.5 pr-1">
        <span className="font-display text-sm italic text-[#7B6955]">—</span>
        <input
          type="text"
          maxLength={14}
          value={blessing.fromName}
          onChange={(e) => onChange({ fromName: e.target.value })}
          placeholder="你的署名"
          className="font-serif-cn w-28 border-b border-dashed border-[#B89A6C]/55 bg-transparent pb-0.5 text-right text-xs font-medium text-[#5A4938] placeholder:text-[#9D8B76]/80 focus:border-solid focus:outline-none"
        />
      </div>

      {/* Embedded Tactile Gold Foil Voucher Strip */}
      <div className="mt-3 rounded-2xl border border-dashed border-[#B88B3E]/65 bg-[#FFFDF8]/85 p-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 flex-1 items-center gap-1.5">
            <Gift className="h-3.5 w-3.5 shrink-0 text-[#C28E36]" />
            <input
              type="text"
              maxLength={16}
              disabled={!voucher.enabled}
              value={voucher.title}
              onChange={(e) => onVoucherChange({ title: e.target.value })}
              placeholder="礼物券标题"
              className={`font-serif-cn min-w-0 flex-1 bg-transparent text-xs font-bold focus:outline-none disabled:opacity-45 ${accentText}`}
            />
          </div>

          <div className="flex shrink-0 items-center gap-1">
            {voucher.enabled && (
              <button
                type="button"
                onClick={cycleVoucherPreset}
                className="inline-flex items-center gap-0.5 rounded-full border border-[#D4AF6A]/60 bg-[#FAF1DC] px-2 py-0.5 text-[10.5px] font-medium text-[#6B4A14] hover:bg-[#F3E2BA]"
              >
                <RefreshCw className="h-2.5 w-2.5" />
                换一款
              </button>
            )}
            <button
              type="button"
              onClick={() => onVoucherChange({ enabled: !voucher.enabled })}
              className={`rounded-full px-2 py-0.5 text-[10.5px] font-medium transition ${
                voucher.enabled
                  ? `${accentRing} ${accentText}`
                  : 'bg-black/8 text-[#7A6B5D]'
              }`}
            >
              {voucher.enabled ? '已夹入' : '不夹券'}
            </button>
          </div>
        </div>

        {voucher.enabled && (
          <div className="mt-2 rounded-xl bg-gradient-to-r from-[#F2D591] via-[#DFB35C] to-[#C8943D] px-3 py-2 shadow-inner">
            <input
              type="text"
              maxLength={34}
              value={voucher.detail}
              onChange={(e) => onVoucherChange({ detail: e.target.value })}
              placeholder="点此填写刮开后看到的承诺内容…"
              className="font-serif-cn w-full bg-transparent text-center text-xs font-semibold text-[#4B2C08] placeholder:text-[#6E4715]/60 focus:outline-none"
            />
          </div>
        )}
      </div>

      <div className="mt-3 space-y-1.5">
        {onSealNow && (
          <button
            type="button"
            onClick={onSealNow}
            className={`flex w-full items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-semibold text-white shadow-md transition hover:brightness-110 active:scale-[0.98] ${
              atmosphere === 'aurora'
                ? 'bg-gradient-to-r from-[#3B7DD8] to-[#2357A2]'
                : 'bg-gradient-to-r from-[#C83D38] to-[#9E2B24]'
            }`}
          >
            <Stamp className="h-3.5 w-3.5" />
            写好了 · 封入水晶球送出
          </button>
        )}
        {onDone && (
          <button
            type="button"
            onClick={onDone}
            className="w-full cursor-pointer py-1 text-center text-[11px] font-medium text-[#7A6A58] hover:text-[#3A2E22]"
          >
            藏进水晶球底座
          </button>
        )}
      </div>
    </div>
  );
};
