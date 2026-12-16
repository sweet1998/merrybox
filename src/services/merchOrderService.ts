import type { PhysicalMerchItemId } from '../data/merchCatalog';

export interface MerchRuntimeConfig {
  wechatId: string;
  qrUrl: string;
  serviceName: string;
  deliveryNote: string;
}

const DEFAULT_MERCH_CONFIG: MerchRuntimeConfig = {
  wechatId: '',
  qrUrl: '',
  serviceName: 'MerryBox 专属定制管家',
  deliveryNote: '支持 1 件起订 · 48 小时印制发货',
};

let cachedConfig: MerchRuntimeConfig | null = null;
let inflightConfigPromise: Promise<MerchRuntimeConfig> | null = null;

export async function fetchMerchConfig(): Promise<MerchRuntimeConfig> {
  if (cachedConfig) return cachedConfig;
  if (inflightConfigPromise) return inflightConfigPromise;

  inflightConfigPromise = (async () => {
    try {
      const res = await fetch('/api/config');
      if (!res.ok) return DEFAULT_MERCH_CONFIG;
      const data = (await res.json()) as { merch?: Partial<MerchRuntimeConfig> };
      const merch = data?.merch;
      if (!merch || typeof merch !== 'object') return DEFAULT_MERCH_CONFIG;
      cachedConfig = {
        wechatId: typeof merch.wechatId === 'string' ? merch.wechatId : '',
        qrUrl: typeof merch.qrUrl === 'string' ? merch.qrUrl : '',
        serviceName:
          typeof merch.serviceName === 'string' && merch.serviceName.trim()
            ? merch.serviceName.trim()
            : DEFAULT_MERCH_CONFIG.serviceName,
        deliveryNote:
          typeof merch.deliveryNote === 'string' && merch.deliveryNote.trim()
            ? merch.deliveryNote.trim()
            : DEFAULT_MERCH_CONFIG.deliveryNote,
      };
      return cachedConfig;
    } catch {
      return DEFAULT_MERCH_CONFIG;
    } finally {
      inflightConfigPromise = null;
    }
  })();

  return inflightConfigPromise;
}

export async function logMerchInquiry(params: {
  cardId: string | null;
  itemId: PhysicalMerchItemId;
  itemTitle: string;
  priceLabel: string;
}): Promise<void> {
  try {
    await fetch('/api/merch-inquiry', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
    });
  } catch {
    // Non-blocking inquiry log
  }
}
