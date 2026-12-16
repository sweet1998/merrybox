import type { PhysicalMerchItemId } from '../data/merchCatalog';
import { isValidOccasionId } from '../data/occasions';
import type { OccasionId } from '../types/studio';

export interface MerchRuntimeConfig {
  wechatId: string;
  qrUrl: string;
  serviceName: string;
  deliveryNote: string;
}

interface RuntimeConfigCache {
  defaultOccasion: OccasionId;
  merch: MerchRuntimeConfig;
}

const DEFAULT_MERCH_CONFIG: MerchRuntimeConfig = {
  wechatId: '',
  qrUrl: '',
  serviceName: 'MerryBox 专属定制管家',
  deliveryNote: '支持 1 件起订 · 48 小时印制发货',
};

let cachedRuntimeConfig: RuntimeConfigCache | null = null;
let inflightConfigPromise: Promise<RuntimeConfigCache> | null = null;

async function loadRuntimeConfig(): Promise<RuntimeConfigCache> {
  if (cachedRuntimeConfig) return cachedRuntimeConfig;
  if (inflightConfigPromise) return inflightConfigPromise;

  inflightConfigPromise = (async () => {
    try {
      const res = await fetch('/api/config');
      if (!res.ok) return { defaultOccasion: 'christmas', merch: DEFAULT_MERCH_CONFIG };
      const data = (await res.json()) as {
        defaultOccasion?: unknown;
        merch?: Partial<MerchRuntimeConfig>;
      };
      const defaultOccasion: OccasionId =
        typeof data.defaultOccasion === 'string' && isValidOccasionId(data.defaultOccasion)
          ? data.defaultOccasion
          : 'christmas';
      const merch = data?.merch;
      const normalizedMerch: MerchRuntimeConfig =
        !merch || typeof merch !== 'object'
          ? DEFAULT_MERCH_CONFIG
          : {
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
      cachedRuntimeConfig = { defaultOccasion, merch: normalizedMerch };
      return cachedRuntimeConfig;
    } catch {
      return { defaultOccasion: 'christmas', merch: DEFAULT_MERCH_CONFIG };
    } finally {
      inflightConfigPromise = null;
    }
  })();

  return inflightConfigPromise;
}

export async function fetchMerchConfig(): Promise<MerchRuntimeConfig> {
  const cfg = await loadRuntimeConfig();
  return cfg.merch;
}

export async function fetchDefaultOccasion(): Promise<OccasionId> {
  const cfg = await loadRuntimeConfig();
  return cfg.defaultOccasion;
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
