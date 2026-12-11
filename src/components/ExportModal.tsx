import React from 'react';
import { Download, X } from 'lucide-react';
import { ATMOSPHERE_UI } from '../data/atmosphere';
import type { AtmosphereId, ExportResult } from '../types/studio';

interface ExportModalProps {
  result: ExportResult | null;
  atmosphere: AtmosphereId;
  onClose: () => void;
}

export const ExportModal: React.FC<ExportModalProps> = ({ result, atmosphere, onClose }) => {
  if (!result) return null;
  const ui = ATMOSPHERE_UI[atmosphere];
  const ua = typeof navigator !== 'undefined' ? navigator.userAgent : '';
  const isWeChat = /MicroMessenger/i.test(ua);
  const isMobile = /iPhone|iPad|iPod|Android|Mobile/i.test(ua);

  const handleDownload = () => {
    const link = document.createElement('a');
    link.href = result.dataUrl;
    link.download = result.filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        className={`animate-sheet-up w-full max-w-[430px] rounded-t-3xl border p-5 shadow-2xl sm:rounded-3xl ${ui.drawerClass}`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-3 flex items-start justify-between gap-3">
          <div>
            <h3 className={`font-serif-cn text-lg font-bold ${ui.headingClass}`}>{result.title}</h3>
            <p className={`mt-0.5 text-xs ${ui.subTextClass}`}>{result.subtitle}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="关闭导出弹窗"
            className={`rounded-full border p-1.5 ${ui.iconBtnClass}`}
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className={`flex max-h-[58vh] items-center justify-center overflow-hidden rounded-2xl border p-3 ${ui.surfaceCardClass}`}>
          <img
            src={result.dataUrl}
            alt={result.title}
            className="max-h-[52vh] w-auto rounded-xl object-contain shadow-xl"
          />
        </div>

        {isWeChat ? (
          <div className="mt-3.5 space-y-3">
            <p className={`text-center text-xs font-medium ${ui.sealAccentTextClass}`}>
              长按上方图片，保存到相册或发给好友
            </p>
            <button
              type="button"
              onClick={onClose}
              className={`w-full cursor-pointer rounded-xl border px-4 py-3 text-sm font-medium transition active:scale-[0.98] ${ui.secondaryButtonClass}`}
            >
              完成
            </button>
          </div>
        ) : (
          <div className="mt-3.5 flex gap-2.5">
            <button
              type="button"
              onClick={handleDownload}
              className={`flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold transition hover:brightness-110 active:scale-[0.98] ${ui.ctaButtonClass}`}
            >
              <Download className="h-4 w-4" />
              {isMobile ? '保存到相册' : '保存图片'}
            </button>
            <button
              type="button"
              onClick={onClose}
              className={`cursor-pointer rounded-xl border px-4 py-3 text-sm font-medium transition ${ui.secondaryButtonClass}`}
            >
              返回
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
