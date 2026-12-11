import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';

const ID_ALPHABET = '23456789abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ';
const SHORT_ID_LEN = 6;
const VALID_ID_RE = /^[A-Za-z0-9_-]{4,16}$/;
const MAX_BODY_BYTES = 650_000;
const MAX_LOCAL_ENTRIES = 2000;
const KV_TTL_SECONDS = 90 * 24 * 60 * 60;
const LOCAL_STORE_PATH = path.join(process.cwd(), '.merrybox-cards.json');

export interface StoredShortCard {
  payload: Record<string, unknown>;
  customArtworkUrl?: string | null;
  createdAt: number;
}

const localStore = new Map<string, StoredShortCard>();
let localLoaded = false;

async function ensureLocalLoaded(): Promise<void> {
  if (localLoaded) return;
  localLoaded = true;
  try {
    const raw = await fs.readFile(LOCAL_STORE_PATH, 'utf8');
    const parsed = JSON.parse(raw) as Record<string, StoredShortCard>;
    if (parsed && typeof parsed === 'object') {
      for (const [key, val] of Object.entries(parsed)) {
        if (VALID_ID_RE.test(key) && val && typeof val === 'object' && val.payload) {
          localStore.set(key, val);
        }
      }
    }
  } catch {
    // Store file does not exist yet
  }
}

async function persistLocalStore(): Promise<void> {
  if (localStore.size > MAX_LOCAL_ENTRIES) {
    const sorted = [...localStore.entries()].sort((a, b) => a[1].createdAt - b[1].createdAt);
    const removeCount = localStore.size - MAX_LOCAL_ENTRIES;
    for (let i = 0; i < removeCount; i += 1) {
      localStore.delete(sorted[i][0]);
    }
  }
  const serialized = JSON.stringify(Object.fromEntries(localStore));
  await fs.writeFile(LOCAL_STORE_PATH, serialized, 'utf8');
}

function generateShortId(): string {
  const bytes = crypto.randomBytes(SHORT_ID_LEN);
  let out = '';
  for (let i = 0; i < SHORT_ID_LEN; i += 1) {
    out += ID_ALPHABET[bytes[i] % ID_ALPHABET.length];
  }
  return out;
}

function getKvConfig(env: Record<string, string | undefined>): { url: string; token: string } | null {
  const url = (env.KV_REST_API_URL || env.UPSTASH_REDIS_REST_URL || '').trim().replace(/\/+$/, '');
  const token = (env.KV_REST_API_TOKEN || env.UPSTASH_REDIS_REST_TOKEN || '').trim();
  if (!url || !token) return null;
  return { url, token };
}

async function kvSetCard(
  kv: { url: string; token: string },
  id: string,
  entry: StoredShortCard
): Promise<boolean> {
  const key = `merrybox:card:${id}`;
  const res = await fetch(kv.url, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${kv.token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(['SET', key, JSON.stringify(entry), 'EX', KV_TTL_SECONDS]),
  });
  if (!res.ok) return false;
  const data = (await res.json()) as { error?: unknown };
  return !data?.error;
}

async function kvGetCard(kv: { url: string; token: string }, id: string): Promise<StoredShortCard | null> {
  const key = `merrybox:card:${id}`;
  const res = await fetch(kv.url, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${kv.token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(['GET', key]),
  });
  if (!res.ok) return null;
  const data = (await res.json()) as { result?: unknown };
  if (!data || !data.result) return null;
  const parsed =
    typeof data.result === 'string' ? (JSON.parse(data.result) as StoredShortCard) : (data.result as StoredShortCard);
  if (!parsed || typeof parsed !== 'object' || !parsed.payload) return null;
  return parsed;
}

export function getStorageStatusWithEnv(env: Record<string, string | undefined>): {
  ok: true;
  storage: 'kv' | 'local' | 'unconfigured';
} {
  const kv = getKvConfig(env);
  if (kv) return { ok: true, storage: 'kv' };
  const isServerless = Boolean(env.VERCEL || env.AWS_LAMBDA_FUNCTION_NAME || env.NETLIFY);
  return { ok: true, storage: isServerless ? 'unconfigured' : 'local' };
}

function validateCardBody(
  body: unknown
): { ok: true; entry: StoredShortCard } | { ok: false; status: number; error: string } {
  if (!body || typeof body !== 'object') {
    return { ok: false, status: 400, error: 'Invalid JSON body' };
  }
  const serialized = JSON.stringify(body);
  if (Buffer.byteLength(serialized, 'utf8') > MAX_BODY_BYTES) {
    return { ok: false, status: 413, error: 'Card payload too large' };
  }

  const record = body as { payload?: unknown; customArtworkUrl?: unknown };
  if (!record.payload || typeof record.payload !== 'object' || Array.isArray(record.payload)) {
    return { ok: false, status: 400, error: 'Missing card payload' };
  }
  const payload = record.payload as Record<string, unknown>;
  if (payload.v !== 1 || typeof payload.presetId !== 'string' || payload.presetId.trim().length === 0) {
    return { ok: false, status: 400, error: 'Invalid card payload fields' };
  }

  let customArtworkUrl: string | null = null;
  if (typeof record.customArtworkUrl === 'string' && record.customArtworkUrl.length > 0) {
    if (!record.customArtworkUrl.startsWith('data:image/')) {
      return { ok: false, status: 400, error: 'Invalid artwork format' };
    }
    customArtworkUrl = record.customArtworkUrl;
  }

  return {
    ok: true,
    entry: {
      payload,
      customArtworkUrl,
      createdAt: Date.now(),
    },
  };
}

export async function createShortCardWithEnv(
  body: unknown,
  env: Record<string, string | undefined>
): Promise<{ ok: true; id: string } | { ok: false; status: number; error: string }> {
  const validated = validateCardBody(body);
  if (!validated.ok) return validated;

  const kv = getKvConfig(env);
  if (kv) {
    for (let attempt = 0; attempt < 5; attempt += 1) {
      const id = generateShortId();
      const existing = await kvGetCard(kv, id);
      if (existing) continue;
      const saved = await kvSetCard(kv, id, validated.entry);
      if (saved) return { ok: true, id };
    }
    return { ok: false, status: 502, error: 'Failed to store card in KV' };
  }

  const isServerless = Boolean(env.VERCEL || env.AWS_LAMBDA_FUNCTION_NAME || env.NETLIFY);
  if (isServerless) {
    return { ok: false, status: 503, error: 'Persistent KV not configured' };
  }

  await ensureLocalLoaded();
  let id = generateShortId();
  for (let attempt = 0; attempt < 5; attempt += 1) {
    if (!localStore.has(id)) break;
    id = generateShortId();
  }
  localStore.set(id, validated.entry);
  try {
    await persistLocalStore();
  } catch {
    // Keep in-memory store working even on read-only fs
  }
  return { ok: true, id };
}

export async function getShortCardWithEnv(
  id: string,
  env: Record<string, string | undefined>
): Promise<StoredShortCard | null> {
  if (!id || !VALID_ID_RE.test(id)) return null;

  const kv = getKvConfig(env);
  if (kv) {
    try {
      return await kvGetCard(kv, id);
    } catch {
      return null;
    }
  }

  await ensureLocalLoaded();
  return localStore.get(id) ?? null;
}

interface ServerlessReq {
  method?: string;
  url?: string;
  query?: Record<string, string | string[] | undefined>;
  body?: unknown;
}

interface ServerlessRes {
  statusCode: number;
  setHeader: (name: string, value: string) => void;
  end: (chunk?: string) => void;
}

export function extractIdFromRequest(req: ServerlessReq): string {
  const queryId = req.query?.id;
  if (typeof queryId === 'string' && queryId) return queryId;
  if (Array.isArray(queryId) && queryId[0]) return queryId[0];

  const rawUrl = req.url || '/';
  try {
    const parsed = new URL(rawUrl, 'http://localhost');
    const paramId = parsed.searchParams.get('id');
    if (paramId) return paramId;
    const match = parsed.pathname.match(/\/api\/cards\/([A-Za-z0-9_-]{4,16})\/?$/);
    if (match) return match[1];
  } catch {
    // Ignore invalid URL
  }
  return '';
}

export default async function handler(req: ServerlessReq, res: ServerlessRes): Promise<void> {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');

  if (req.method === 'POST') {
    let body: unknown = req.body;
    if (typeof req.body === 'string') {
      try {
        body = JSON.parse(req.body);
      } catch {
        body = null;
      }
    }
    const result = await createShortCardWithEnv(body, process.env);
    if (!result.ok) {
      res.statusCode = result.status;
      res.end(JSON.stringify({ error: result.error }));
      return;
    }
    res.statusCode = 201;
    res.end(JSON.stringify({ id: result.id }));
    return;
  }

  if (req.method === 'GET') {
    const rawUrl = req.url || '/';
    const isHealth =
      req.query?.health === '1' ||
      (() => {
        try {
          return new URL(rawUrl, 'http://localhost').searchParams.get('health') === '1';
        } catch {
          return false;
        }
      })();
    if (isHealth) {
      res.statusCode = 200;
      res.end(JSON.stringify(getStorageStatusWithEnv(process.env)));
      return;
    }

    const id = extractIdFromRequest(req);
    const card = await getShortCardWithEnv(id, process.env);
    if (!card) {
      res.statusCode = 404;
      res.end(JSON.stringify({ error: 'Not Found' }));
      return;
    }
    res.statusCode = 200;
    res.end(
      JSON.stringify({
        payload: card.payload,
        customArtworkUrl: card.customArtworkUrl ?? null,
      })
    );
    return;
  }

  res.statusCode = 405;
  res.end(JSON.stringify({ error: 'Method Not Allowed' }));
}
