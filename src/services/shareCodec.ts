import { ARTWORK_PRESETS } from '../data/artworks';
import { defaultEnvelopeForAtmosphere, resolveAtmosphere } from '../data/atmosphere';
import { ALL_CURATED_BLESSINGS, VOUCHER_PRESETS } from '../data/blessings';
import { STICKER_PRESETS } from '../data/stickers';
import type {
  CardReceipt,
  CardStatusResponse,
  CardTemplateId,
  EnvelopeStyleId,
  FilterId,
  MusicTrackId,
  OccasionId,
  StickerInstance,
  StudioState,
  TimeLockId,
  VoucherState,
  WaxSealId,
} from '../types/studio';

export interface SharedCardPayload {
  v: 1;
  occasionId?: OccasionId;
  presetId: string;
  filterId: FilterId;
  cardTemplate: CardTemplateId;
  toName: string;
  fromName: string;
  text: string;
  stickers: Array<Pick<StickerInstance, 'presetId' | 'x' | 'y' | 'scale' | 'rotation'>>;
  envelopeStyle: EnvelopeStyleId;
  waxSeal: WaxSealId;
  musicTrack: MusicTrackId;
  timeLock: TimeLockId;
  voucher: VoucherState;
}

const FILTER_IDS: FilterId[] = ['original', 'hearth', 'snowblue', 'vintage', 'firstsnow'];
const TEMPLATE_IDS: CardTemplateId[] = ['foil', 'polaroid', 'postcard'];
const ENVELOPE_IDS: EnvelopeStyleId[] = [
  'ice-aurora',
  'ivory-crimson',
  'pine-gold',
  'burgundy-velvet',
];
const WAX_SEAL_IDS: WaxSealId[] = ['heart', 'tree', 'star'];
const MUSIC_TRACK_IDS: MusicTrackId[] = [
  'wish',
  'jingle',
  'silent',
  'none',
  'newyear',
  'birthday',
  'spring',
];
const TIME_LOCK_IDS: TimeLockId[] = ['none', 'eve', 'christmas'];
const OCCASION_IDS: OccasionId[] = ['christmas', 'newyear', 'birthday'];
const SHORT_PATH_RE = /^\/c\/([A-Za-z0-9_-]{4,16})\/?$/;
const VALID_SHORT_ID_RE = /^[A-Za-z0-9_-]{4,16}$/;
const VALID_TRACK_TOKEN_RE = /^[A-Za-z0-9_-]{6,24}$/;
const MAX_COMPACT_IMAGE_BYTES = 350_000;

function normalizeReceipt(raw: unknown): CardReceipt | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Partial<CardReceipt>;
  return {
    openedAt: typeof r.openedAt === 'number' && Number.isFinite(r.openedAt) ? r.openedAt : null,
    openCount: typeof r.openCount === 'number' && Number.isFinite(r.openCount) ? r.openCount : 0,
    voucherClaimedAt:
      typeof r.voucherClaimedAt === 'number' && Number.isFinite(r.voucherClaimedAt)
        ? r.voucherClaimedAt
        : null,
    reaction: typeof r.reaction === 'string' ? r.reaction : '',
    replyNote: typeof r.replyNote === 'string' ? r.replyNote : '',
  };
}

function toBase64Url(input: string): string {
  const bytes = new TextEncoder().encode(input);
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(encoded: string): string {
  const padded = encoded.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((encoded.length + 3) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new TextDecoder().decode(bytes);
}

function normalizeSharedPayload(raw: unknown): SharedCardPayload | null {
  if (!raw || typeof raw !== 'object') return null;
  const parsed = raw as Partial<SharedCardPayload>;
  if (parsed.v !== 1 || typeof parsed.presetId !== 'string' || !parsed.presetId) return null;

  return {
    v: 1,
    occasionId: OCCASION_IDS.includes(parsed.occasionId as OccasionId)
      ? (parsed.occasionId as OccasionId)
      : 'christmas',
    presetId: parsed.presetId,
    filterId: FILTER_IDS.includes(parsed.filterId as FilterId) ? (parsed.filterId as FilterId) : 'original',
    cardTemplate: TEMPLATE_IDS.includes(parsed.cardTemplate as CardTemplateId)
      ? (parsed.cardTemplate as CardTemplateId)
      : 'foil',
    toName: typeof parsed.toName === 'string' ? parsed.toName : '',
    fromName: typeof parsed.fromName === 'string' ? parsed.fromName : '',
    text: typeof parsed.text === 'string' ? parsed.text : '',
    stickers: Array.isArray(parsed.stickers) ? parsed.stickers : [],
    envelopeStyle: ENVELOPE_IDS.includes(parsed.envelopeStyle as EnvelopeStyleId)
      ? (parsed.envelopeStyle as EnvelopeStyleId)
      : 'ivory-crimson',
    waxSeal: WAX_SEAL_IDS.includes(parsed.waxSeal as WaxSealId) ? (parsed.waxSeal as WaxSealId) : 'heart',
    musicTrack: MUSIC_TRACK_IDS.includes(parsed.musicTrack as MusicTrackId)
      ? (parsed.musicTrack as MusicTrackId)
      : 'wish',
    timeLock: TIME_LOCK_IDS.includes(parsed.timeLock as TimeLockId)
      ? (parsed.timeLock as TimeLockId)
      : 'none',
    voucher:
      parsed.voucher && typeof parsed.voucher.title === 'string'
        ? {
            enabled: Boolean(parsed.voucher.enabled),
            title: parsed.voucher.title,
            detail: typeof parsed.voucher.detail === 'string' ? parsed.voucher.detail : '',
          }
        : { enabled: false, title: '', detail: '' },
  };
}

export function extractShortCardId(pathname: string, search: string): string | null {
  const pathMatch = pathname.match(SHORT_PATH_RE);
  if (pathMatch) return pathMatch[1];

  try {
    const queryId = new URLSearchParams(search).get('s');
    if (queryId && VALID_SHORT_ID_RE.test(queryId)) return queryId;
  } catch {
    // Ignore malformed query string
  }
  return null;
}

export function extractTrackToken(search: string): string | null {
  try {
    const token = new URLSearchParams(search).get('track');
    if (token && VALID_TRACK_TOKEN_RE.test(token)) return token;
  } catch {
    // Ignore malformed query string
  }
  return null;
}

export function canEncodeShareLink(state: StudioState): boolean {
  return state.artworkSource === 'preset';
}

export function studioStateToSharedPayload(state: StudioState): SharedCardPayload {
  return {
    v: 1,
    occasionId: state.occasionId,
    presetId: state.presetId,
    filterId: state.filterId,
    cardTemplate: state.cardTemplate,
    toName: state.blessing.toName,
    fromName: state.blessing.fromName,
    text: state.blessing.text,
    stickers: state.stickers.map(({ presetId, x, y, scale, rotation }) => ({
      presetId,
      x: Math.round(x * 10) / 10,
      y: Math.round(y * 10) / 10,
      scale: Math.round(scale * 100) / 100,
      rotation: Math.round(rotation),
    })),
    envelopeStyle: state.envelopeStyle,
    waxSeal: state.waxSeal,
    musicTrack: state.musicTrack,
    timeLock: state.timeLock,
    voucher: { ...state.voucher },
  };
}

function encodeCompactPayload(payload: SharedCardPayload): string {
  const presetIdx = ARTWORK_PRESETS.findIndex((item) => item.id === payload.presetId);
  const presetToken: number | string = presetIdx >= 0 ? presetIdx : payload.presetId;

  const textIdx = ALL_CURATED_BLESSINGS.indexOf(payload.text);
  const textToken: number | string = textIdx >= 0 ? textIdx : payload.text;

  let voucherToken: number | [string, string] = 0;
  if (payload.voucher.enabled) {
    const vIdx = VOUCHER_PRESETS.findIndex(
      (v) => v.title === payload.voucher.title && v.detail === payload.voucher.detail
    );
    voucherToken = vIdx >= 0 ? vIdx + 1 : [payload.voucher.title, payload.voucher.detail];
  }

  const defaultEnv = defaultEnvelopeForAtmosphere(
    resolveAtmosphere('preset', payload.presetId, payload.occasionId)
  );
  const templateIdx = Math.max(0, TEMPLATE_IDS.indexOf(payload.cardTemplate));
  const filterIdx = Math.max(0, FILTER_IDS.indexOf(payload.filterId));
  const envIdx =
    payload.envelopeStyle === defaultEnv ? 0 : Math.max(1, ENVELOPE_IDS.indexOf(payload.envelopeStyle) + 1);
  const waxIdx = Math.max(0, WAX_SEAL_IDS.indexOf(payload.waxSeal));
  const musicIdx = Math.max(0, MUSIC_TRACK_IDS.indexOf(payload.musicTrack));
  const timeLockIdx = Math.max(0, TIME_LOCK_IDS.indexOf(payload.timeLock));
  const occasionIdx = Math.max(0, OCCASION_IDS.indexOf(payload.occasionId ?? 'christmas'));

  const stickersPacked = payload.stickers.map((s) => {
    const stIdx = STICKER_PRESETS.findIndex((p) => p.id === s.presetId);
    const idToken: number | string = stIdx >= 0 ? stIdx : s.presetId;
    return [
      idToken,
      Math.round(s.x * 10),
      Math.round(s.y * 10),
      Math.round(s.scale * 100),
      Math.round(s.rotation),
    ];
  });

  const tuple: unknown[] = [
    presetToken,
    payload.toName,
    payload.fromName,
    textToken,
    voucherToken,
    templateIdx,
    filterIdx,
    envIdx,
    waxIdx,
    musicIdx,
    timeLockIdx,
    stickersPacked,
    occasionIdx,
  ];

  // Trim trailing default slots (index 5..11) to keep static ?c= links ultra-short
  while (tuple.length > 5) {
    const tail = tuple[tuple.length - 1];
    const isEmptyStickers = Array.isArray(tail) && tail.length === 0;
    if (tail === 0 || isEmptyStickers) {
      tuple.pop();
    } else {
      break;
    }
  }

  return toBase64Url(JSON.stringify(tuple));
}

function decodeCompactPayload(raw: string): SharedCardPayload | null {
  try {
    const tuple = JSON.parse(fromBase64Url(raw)) as unknown[];
    if (!Array.isArray(tuple) || tuple.length < 4) return null;

    const presetToken = tuple[0];
    const presetId =
      typeof presetToken === 'number'
        ? (ARTWORK_PRESETS[presetToken]?.id ?? ARTWORK_PRESETS[0].id)
        : typeof presetToken === 'string' && presetToken
          ? presetToken
          : ARTWORK_PRESETS[0].id;

    const toName = typeof tuple[1] === 'string' ? tuple[1] : '';
    const fromName = typeof tuple[2] === 'string' ? tuple[2] : '';

    const textToken = tuple[3];
    const text =
      typeof textToken === 'number'
        ? (ALL_CURATED_BLESSINGS[textToken] ?? '')
        : typeof textToken === 'string'
          ? textToken
          : '';

    const voucherToken = tuple[4];
    let voucher: VoucherState = { enabled: false, title: '', detail: '' };
    if (typeof voucherToken === 'number' && voucherToken > 0) {
      const preset = VOUCHER_PRESETS[voucherToken - 1];
      if (preset) voucher = { enabled: true, title: preset.title, detail: preset.detail };
    } else if (Array.isArray(voucherToken) && typeof voucherToken[0] === 'string') {
      voucher = {
        enabled: true,
        title: voucherToken[0],
        detail: typeof voucherToken[1] === 'string' ? voucherToken[1] : '',
      };
    }

    const templateIdx = typeof tuple[5] === 'number' ? tuple[5] : 0;
    const filterIdx = typeof tuple[6] === 'number' ? tuple[6] : 0;
    const envCode = typeof tuple[7] === 'number' ? tuple[7] : 0;
    const waxIdx = typeof tuple[8] === 'number' ? tuple[8] : 0;
    const musicIdx = typeof tuple[9] === 'number' ? tuple[9] : 0;
    const timeLockIdx = typeof tuple[10] === 'number' ? tuple[10] : 0;
    const rawStickers = Array.isArray(tuple[11]) ? tuple[11] : [];
    const occasionIdx = typeof tuple[12] === 'number' ? tuple[12] : 0;

    const defaultEnv = defaultEnvelopeForAtmosphere(
      resolveAtmosphere('preset', presetId, OCCASION_IDS[occasionIdx] ?? 'christmas')
    );
    const envelopeStyle =
      envCode === 0 ? defaultEnv : (ENVELOPE_IDS[envCode - 1] ?? defaultEnv);

    const stickers = rawStickers
      .filter((item): item is unknown[] => Array.isArray(item) && item.length >= 3)
      .map((item) => {
        const stToken = item[0];
        const preset =
          typeof stToken === 'number'
            ? (STICKER_PRESETS[stToken]?.id ?? STICKER_PRESETS[0].id)
            : typeof stToken === 'string'
              ? stToken
              : STICKER_PRESETS[0].id;
        return {
          presetId: preset,
          x: (Number(item[1]) || 500) / 10,
          y: (Number(item[2]) || 420) / 10,
          scale: (Number(item[3]) || 100) / 100,
          rotation: Number(item[4]) || 0,
        };
      });

    return {
      v: 1,
      occasionId: OCCASION_IDS[occasionIdx] ?? 'christmas',
      presetId,
      filterId: FILTER_IDS[filterIdx] ?? 'original',
      cardTemplate: TEMPLATE_IDS[templateIdx] ?? 'foil',
      toName,
      fromName,
      text,
      stickers,
      envelopeStyle,
      waxSeal: WAX_SEAL_IDS[waxIdx] ?? 'heart',
      musicTrack: MUSIC_TRACK_IDS[musicIdx] ?? 'wish',
      timeLock: TIME_LOCK_IDS[timeLockIdx] ?? 'none',
      voucher,
    };
  } catch {
    return null;
  }
}

export function encodeCardShareUrl(state: StudioState): { ok: true; url: string } | { ok: false; reason: string } {
  if (!canEncodeShareLink(state)) {
    return {
      ok: false,
      reason:
        '自定义上传的照片仅保存在您的本地设备，无法通过离线链接传输；请点击「保存高清贺卡」发给好友，或切换内置圣诞插画生成短链接。',
    };
  }

  const payload = studioStateToSharedPayload(state);
  const compact = encodeCompactPayload(payload);
  const url = `${window.location.origin}/?c=${compact}`;
  return { ok: true, url };
}

export function decodeCardFromUrl(search: string): SharedCardPayload | null {
  try {
    const params = new URLSearchParams(search);
    const compactRaw = params.get('c');
    if (compactRaw) {
      const compactDecoded = decodeCompactPayload(compactRaw);
      if (compactDecoded) return compactDecoded;
    }

    const legacyRaw = params.get('card');
    if (!legacyRaw) return null;
    const parsed = JSON.parse(fromBase64Url(legacyRaw));
    return normalizeSharedPayload(parsed);
  } catch {
    return null;
  }
}

function renderScaledJpeg(img: HTMLImageElement, maxSide: number, quality: number): string | null {
  const scale = Math.min(1, maxSide / Math.max(img.width || 1, img.height || 1));
  const w = Math.max(1, Math.round((img.width || maxSide) * scale));
  const h = Math.max(1, Math.round((img.height || maxSide) * scale));
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.drawImage(img, 0, 0, w, h);
  return canvas.toDataURL('image/jpeg', quality);
}

export async function compressUploadedImage(
  dataUrl: string,
  maxSide = 960,
  maxBytes = 320_000
): Promise<string> {
  if (!dataUrl || typeof document === 'undefined') return dataUrl;
  if (dataUrl.length <= maxBytes && dataUrl.startsWith('data:image/jpeg')) return dataUrl;

  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      try {
        const first = renderScaledJpeg(img, maxSide, 0.82);
        if (first && first.length <= maxBytes) {
          resolve(first);
          return;
        }
        const second = renderScaledJpeg(img, Math.min(maxSide, 720), 0.72);
        if (second && second.length <= maxBytes) {
          resolve(second);
          return;
        }
        resolve(second || first || dataUrl);
      } catch {
        resolve(dataUrl);
      }
    };
    img.onerror = () => resolve(dataUrl);
    img.src = dataUrl;
  });
}

async function compressUploadedArtworkForShare(dataUrl: string): Promise<string | null> {
  if (!dataUrl || typeof document === 'undefined') return null;
  if (dataUrl.length <= MAX_COMPACT_IMAGE_BYTES) return dataUrl;
  const compressed = await compressUploadedImage(dataUrl, 720, MAX_COMPACT_IMAGE_BYTES);
  return compressed.length <= MAX_COMPACT_IMAGE_BYTES ? compressed : null;
}

export type CreateShortShareResult =
  | { ok: true; url: string; mode: 'short'; id: string; ownerToken?: string }
  | { ok: true; url: string; mode: 'compact' }
  | { ok: false; reason: string };

export async function createShortCardShareUrl(state: StudioState): Promise<CreateShortShareResult> {
  const payload = studioStateToSharedPayload(state);
  let customArtworkUrl: string | null = null;
  if (state.artworkSource === 'upload' && state.uploadedDataUrl) {
    customArtworkUrl = await compressUploadedArtworkForShare(state.uploadedDataUrl);
  }

  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 3500);
  try {
    const res = await fetch('/api/cards', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        payload,
        ...(customArtworkUrl ? { customArtworkUrl } : {}),
      }),
      signal: controller.signal,
    });
    if (res.ok) {
      const data = (await res.json()) as { id?: unknown; ownerToken?: unknown };
      if (typeof data?.id === 'string' && VALID_SHORT_ID_RE.test(data.id)) {
        const ownerToken =
          typeof data.ownerToken === 'string' && VALID_TRACK_TOKEN_RE.test(data.ownerToken)
            ? data.ownerToken
            : undefined;
        return {
          ok: true,
          url: `${window.location.origin}/c/${data.id}`,
          mode: 'short',
          id: data.id,
          ownerToken,
        };
      }
    }
  } catch {
    // Fall back to compact static link below when backend is unavailable
  } finally {
    window.clearTimeout(timer);
  }

  const fallback = encodeCardShareUrl(state);
  if (!fallback.ok) return fallback;
  return { ok: true, url: fallback.url, mode: 'compact' };
}

export async function fetchShortCardById(id: string): Promise<{
  payload: SharedCardPayload;
  customArtworkUrl?: string | null;
  receipt?: CardReceipt | null;
} | null> {
  if (!VALID_SHORT_ID_RE.test(id)) return null;
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 4500);
  try {
    const res = await fetch(`/api/cards?id=${encodeURIComponent(id)}`, {
      signal: controller.signal,
    });
    if (!res.ok) return null;
    const data = (await res.json()) as {
      payload?: unknown;
      customArtworkUrl?: unknown;
      receipt?: unknown;
    };
    const normalized = normalizeSharedPayload(data?.payload);
    if (!normalized) return null;
    const customArtworkUrl =
      typeof data.customArtworkUrl === 'string' && data.customArtworkUrl.startsWith('data:image/')
        ? data.customArtworkUrl
        : null;
    return {
      payload: normalized,
      customArtworkUrl,
      receipt: normalizeReceipt(data?.receipt),
    };
  } catch {
    return null;
  } finally {
    window.clearTimeout(timer);
  }
}

export async function reportCardOpened(id: string): Promise<CardReceipt | null> {
  if (!VALID_SHORT_ID_RE.test(id)) return null;
  try {
    const res = await fetch(`/api/cards/${encodeURIComponent(id)}/event`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ type: 'opened' }),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { receipt?: unknown };
    return normalizeReceipt(data?.receipt);
  } catch {
    return null;
  }
}

export async function submitVoucherReceipt(
  id: string,
  reaction: string,
  replyNote: string
): Promise<CardReceipt | null> {
  if (!VALID_SHORT_ID_RE.test(id)) return null;
  try {
    const res = await fetch(`/api/cards/${encodeURIComponent(id)}/receipt`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ reaction, replyNote }),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { receipt?: unknown };
    return normalizeReceipt(data?.receipt);
  } catch {
    return null;
  }
}

export async function fetchCardStatus(
  id: string,
  ownerToken: string
): Promise<CardStatusResponse | null> {
  if (!VALID_SHORT_ID_RE.test(id) || !VALID_TRACK_TOKEN_RE.test(ownerToken)) return null;
  try {
    const res = await fetch(
      `/api/cards/${encodeURIComponent(id)}/status?token=${encodeURIComponent(ownerToken)}`
    );
    if (!res.ok) return null;
    const data = (await res.json()) as Partial<CardStatusResponse>;
    if (typeof data?.id !== 'string') return null;
    return {
      id: data.id,
      createdAt: typeof data.createdAt === 'number' ? data.createdAt : Date.now(),
      toName: typeof data.toName === 'string' ? data.toName : '',
      fromName: typeof data.fromName === 'string' ? data.fromName : '',
      voucherTitle: typeof data.voucherTitle === 'string' ? data.voucherTitle : '',
      receipt: normalizeReceipt(data.receipt),
    };
  } catch {
    return null;
  }
}
