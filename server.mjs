import crypto from 'node:crypto';
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT_DIR = path.dirname(fileURLToPath(import.meta.url));
const DIST_DIR = path.resolve(ROOT_DIR, 'dist');
const INDEX_PATH = path.join(DIST_DIR, 'index.html');
const STORE_PATH = path.resolve(ROOT_DIR, '.merrybox-cards.json');
const ORDERS_PATH = path.resolve(ROOT_DIR, '.merrybox-orders.json');

const HOST = process.env.HOST || '0.0.0.0';
const PORT = Number(process.env.PORT || 3000);

const ID_ALPHABET = '23456789abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ';
const SHORT_ID_LEN = 6;
const VALID_ID_RE = /^[A-Za-z0-9_-]{4,16}$/;
const MAX_CARDS_BODY_BYTES = 650_000;
const MAX_BLESSING_BODY_BYTES = 64_000;
const MAX_LOCAL_ENTRIES = 2000;
const MAX_LOCAL_ORDERS = 1000;
const VALID_MERCH_ITEMS = new Set(['postcard', 'keychain', 'mug', 'tote']);
const KV_TTL_SECONDS = 90 * 24 * 60 * 60;

const RECIPIENT_LABELS = {
  friend: '好朋友/闺蜜/哥们',
  lover: '恋人/爱人/暧昧对象',
  family: '家人/父母',
  colleague: '同事/合作伙伴',
  self: '自己',
};

const TONE_LABELS = {
  warm: '走心温暖、有烟火气和治愈感',
  funny: '幽默调皮、略带一点可爱的发疯或段子感但真诚',
  poetic: '文艺浪漫、有冬日画面感与诗意',
  short: '简短高级、留白克制、适合印在贺卡封面',
};

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.mp4': 'video/mp4',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
};

function loadDotEnv() {
  const fileVars = {};
  for (const name of ['.env', '.env.local']) {
    const filePath = path.join(ROOT_DIR, name);
    try {
      const content = fs.readFileSync(filePath, 'utf8');
      for (const rawLine of content.split(/\r?\n/)) {
        const line = rawLine.trim();
        if (!line || line.startsWith('#')) continue;
        const eqIdx = line.indexOf('=');
        if (eqIdx <= 0) continue;
        const key = line.slice(0, eqIdx).trim();
        let val = line.slice(eqIdx + 1).trim();
        if (
          (val.startsWith('"') && val.endsWith('"')) ||
          (val.startsWith("'") && val.endsWith("'"))
        ) {
          val = val.slice(1, -1);
        }
        fileVars[key] = val;
      }
    } catch {
      // Optional file
    }
  }
  return { ...fileVars, ...process.env };
}

const RUNTIME_ENV = loadDotEnv();

const localStore = new Map();
let localLoaded = false;

async function ensureLocalLoaded() {
  if (localLoaded) return;
  localLoaded = true;
  try {
    const raw = await fsp.readFile(STORE_PATH, 'utf8');
    const parsed = JSON.parse(raw);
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

async function persistLocalStore() {
  if (localStore.size > MAX_LOCAL_ENTRIES) {
    const sorted = [...localStore.entries()].sort((a, b) => a[1].createdAt - b[1].createdAt);
    const removeCount = localStore.size - MAX_LOCAL_ENTRIES;
    for (let i = 0; i < removeCount; i += 1) {
      localStore.delete(sorted[i][0]);
    }
  }
  const serialized = JSON.stringify(Object.fromEntries(localStore));
  const tmpPath = `${STORE_PATH}.tmp`;
  await fsp.writeFile(tmpPath, serialized, 'utf8');
  await fsp.rename(tmpPath, STORE_PATH);
}

const localOrders = [];
let ordersLoaded = false;

async function ensureOrdersLoaded() {
  if (ordersLoaded) return;
  ordersLoaded = true;
  try {
    const raw = await fsp.readFile(ORDERS_PATH, 'utf8');
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      for (const item of parsed.slice(-MAX_LOCAL_ORDERS)) {
        if (item && typeof item === 'object') {
          localOrders.push(item);
        }
      }
    }
  } catch {
    // Orders file does not exist yet
  }
}

async function persistOrders() {
  if (localOrders.length > MAX_LOCAL_ORDERS) {
    localOrders.splice(0, localOrders.length - MAX_LOCAL_ORDERS);
  }
  const tmpPath = `${ORDERS_PATH}.tmp`;
  await fsp.writeFile(tmpPath, JSON.stringify(localOrders), 'utf8');
  await fsp.rename(tmpPath, ORDERS_PATH);
}

function generateRandomToken(len) {
  const bytes = crypto.randomBytes(len);
  let out = '';
  for (let i = 0; i < len; i += 1) {
    out += ID_ALPHABET[bytes[i] % ID_ALPHABET.length];
  }
  return out;
}

function generateShortId() {
  return generateRandomToken(SHORT_ID_LEN);
}

function generateOwnerToken() {
  return generateRandomToken(10);
}

function createInitialReceipt() {
  return {
    openedAt: null,
    openCount: 0,
    voucherClaimedAt: null,
    reaction: '',
    replyNote: '',
  };
}

function normalizeReceipt(raw) {
  if (!raw || typeof raw !== 'object') return createInitialReceipt();
  return {
    openedAt: typeof raw.openedAt === 'number' && Number.isFinite(raw.openedAt) ? raw.openedAt : null,
    openCount: typeof raw.openCount === 'number' && Number.isFinite(raw.openCount) ? raw.openCount : 0,
    voucherClaimedAt:
      typeof raw.voucherClaimedAt === 'number' && Number.isFinite(raw.voucherClaimedAt)
        ? raw.voucherClaimedAt
        : null,
    reaction: typeof raw.reaction === 'string' ? raw.reaction.slice(0, 24) : '',
    replyNote: typeof raw.replyNote === 'string' ? raw.replyNote.slice(0, 60) : '',
  };
}

function tokensMatch(expected, actual) {
  if (typeof expected !== 'string' || typeof actual !== 'string' || !expected || !actual) {
    return false;
  }
  const a = Buffer.from(expected, 'utf8');
  const b = Buffer.from(actual, 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

function getKvConfig() {
  const url = (RUNTIME_ENV.KV_REST_API_URL || RUNTIME_ENV.UPSTASH_REDIS_REST_URL || '')
    .trim()
    .replace(/\/+$/, '');
  const token = (RUNTIME_ENV.KV_REST_API_TOKEN || RUNTIME_ENV.UPSTASH_REDIS_REST_TOKEN || '').trim();
  if (!url || !token) return null;
  return { url, token };
}

async function kvSetCard(kv, id, entry) {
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
  const data = await res.json();
  return !data?.error;
}

async function kvGetCard(kv, id) {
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
  const data = await res.json();
  if (!data || !data.result) return null;
  const parsed = typeof data.result === 'string' ? JSON.parse(data.result) : data.result;
  if (!parsed || typeof parsed !== 'object' || !parsed.payload) return null;
  return parsed;
}

function readJsonBody(req, maxBytes) {
  return new Promise((resolve) => {
    const chunks = [];
    let totalBytes = 0;
    let exceeded = false;
    req.on('data', (chunk) => {
      totalBytes += chunk.length;
      if (totalBytes > maxBytes) {
        exceeded = true;
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      if (exceeded) {
        resolve({ ok: false, status: 413, error: 'Payload too large' });
        return;
      }
      try {
        const raw = Buffer.concat(chunks).toString('utf8');
        resolve({ ok: true, data: raw ? JSON.parse(raw) : {} });
      } catch {
        resolve({ ok: false, status: 400, error: 'Invalid JSON body' });
      }
    });
    req.on('error', () => resolve({ ok: false, status: 400, error: 'Invalid request body' }));
  });
}

function sendJson(res, status, data) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(data));
}

function validateCardBody(body) {
  if (!body || typeof body !== 'object') {
    return { ok: false, status: 400, error: 'Invalid JSON body' };
  }
  const serialized = JSON.stringify(body);
  if (Buffer.byteLength(serialized, 'utf8') > MAX_CARDS_BODY_BYTES) {
    return { ok: false, status: 413, error: 'Card payload too large' };
  }
  const { payload, customArtworkUrl } = body;
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    return { ok: false, status: 400, error: 'Missing card payload' };
  }
  if (payload.v !== 1 || typeof payload.presetId !== 'string' || payload.presetId.trim().length === 0) {
    return { ok: false, status: 400, error: 'Invalid card payload fields' };
  }
  let validArtwork = null;
  if (typeof customArtworkUrl === 'string' && customArtworkUrl.length > 0) {
    if (!customArtworkUrl.startsWith('data:image/')) {
      return { ok: false, status: 400, error: 'Invalid artwork format' };
    }
    validArtwork = customArtworkUrl;
  }
  return {
    ok: true,
    entry: {
      payload,
      customArtworkUrl: validArtwork,
      createdAt: Date.now(),
      ownerToken: generateOwnerToken(),
      receipt: createInitialReceipt(),
    },
  };
}

async function loadCardById(kv, id) {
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

async function saveCardById(kv, id, entry) {
  if (kv) {
    return kvSetCard(kv, id, entry);
  }
  await ensureLocalLoaded();
  localStore.set(id, entry);
  try {
    await persistLocalStore();
  } catch {
    // Keep in-memory store active if disk write fails
  }
  return true;
}

async function handleCardsApi(req, res, parsedUrl) {
  const kv = getKvConfig();
  const subRouteMatch = parsedUrl.pathname.match(
    /^\/api\/cards\/([A-Za-z0-9_-]{4,16})\/(event|receipt|status)\/?$/
  );

  if (subRouteMatch) {
    const id = subRouteMatch[1];
    const action = subRouteMatch[2];
    const card = await loadCardById(kv, id);
    if (!card) {
      sendJson(res, 404, { error: 'Not Found' });
      return;
    }

    if (action === 'status') {
      if (req.method !== 'GET') {
        sendJson(res, 405, { error: 'Method Not Allowed' });
        return;
      }
      const token = parsedUrl.searchParams.get('token') || '';
      if (!tokensMatch(card.ownerToken, token)) {
        sendJson(res, 403, { error: 'Forbidden' });
        return;
      }
      sendJson(res, 200, {
        id,
        createdAt: card.createdAt ?? Date.now(),
        toName: typeof card.payload?.toName === 'string' ? card.payload.toName : '',
        fromName: typeof card.payload?.fromName === 'string' ? card.payload.fromName : '',
        voucherTitle:
          card.payload?.voucher?.enabled && typeof card.payload.voucher.title === 'string'
            ? card.payload.voucher.title
            : '',
        receipt: normalizeReceipt(card.receipt),
      });
      return;
    }

    if (req.method !== 'POST') {
      sendJson(res, 405, { error: 'Method Not Allowed' });
      return;
    }

    const bodyRes = await readJsonBody(req, 8_192);
    if (!bodyRes.ok) {
      sendJson(res, bodyRes.status, { error: bodyRes.error });
      return;
    }

    const receipt = normalizeReceipt(card.receipt);

    if (action === 'event') {
      if (bodyRes.data?.type !== 'opened') {
        sendJson(res, 400, { error: 'Unsupported event type' });
        return;
      }
      const nextReceipt = {
        ...receipt,
        openedAt: receipt.openedAt || Date.now(),
        openCount: receipt.openCount + 1,
      };
      const saved = await saveCardById(kv, id, { ...card, receipt: nextReceipt });
      if (!saved) {
        sendJson(res, 502, { error: 'Failed to save card event' });
        return;
      }
      sendJson(res, 200, { ok: true, receipt: nextReceipt });
      return;
    }

    if (action === 'receipt') {
      const reaction =
        typeof bodyRes.data?.reaction === 'string' ? bodyRes.data.reaction.trim().slice(0, 24) : '';
      const replyNote =
        typeof bodyRes.data?.replyNote === 'string' ? bodyRes.data.replyNote.trim().slice(0, 60) : '';
      const now = Date.now();
      const nextReceipt = {
        openedAt: receipt.openedAt || now,
        openCount: Math.max(1, receipt.openCount || 0),
        voucherClaimedAt: receipt.voucherClaimedAt || now,
        reaction,
        replyNote,
      };
      const saved = await saveCardById(kv, id, { ...card, receipt: nextReceipt });
      if (!saved) {
        sendJson(res, 502, { error: 'Failed to save voucher receipt' });
        return;
      }
      sendJson(res, 200, { ok: true, receipt: nextReceipt });
      return;
    }
  }

  if (req.method === 'POST') {
    const bodyRes = await readJsonBody(req, MAX_CARDS_BODY_BYTES);
    if (!bodyRes.ok) {
      sendJson(res, bodyRes.status, { error: bodyRes.error });
      return;
    }
    const validated = validateCardBody(bodyRes.data);
    if (!validated.ok) {
      sendJson(res, validated.status, { error: validated.error });
      return;
    }
    if (kv) {
      for (let attempt = 0; attempt < 5; attempt += 1) {
        const id = generateShortId();
        const existing = await kvGetCard(kv, id);
        if (existing) continue;
        const saved = await kvSetCard(kv, id, validated.entry);
        if (saved) {
          sendJson(res, 201, { id, ownerToken: validated.entry.ownerToken });
          return;
        }
      }
      sendJson(res, 502, { error: 'Failed to store card in KV' });
      return;
    }

    await ensureLocalLoaded();
    let id = generateShortId();
    for (let attempt = 0; attempt < 5; attempt += 1) {
      if (!localStore.has(id)) break;
      id = generateShortId();
    }
    await saveCardById(null, id, validated.entry);
    sendJson(res, 201, { id, ownerToken: validated.entry.ownerToken });
    return;
  }

  if (req.method === 'GET') {
    if (parsedUrl.searchParams.get('health') === '1') {
      sendJson(res, 200, { ok: true, storage: kv ? 'kv' : 'local' });
      return;
    }
    const pathMatch = parsedUrl.pathname.match(/^\/api\/cards\/([A-Za-z0-9_-]{4,16})\/?$/);
    const id = parsedUrl.searchParams.get('id') || pathMatch?.[1] || '';
    if (!id || !VALID_ID_RE.test(id)) {
      sendJson(res, 404, { error: 'Not Found' });
      return;
    }

    const card = await loadCardById(kv, id);
    if (!card) {
      sendJson(res, 404, { error: 'Not Found' });
      return;
    }
    sendJson(res, 200, {
      payload: card.payload,
      customArtworkUrl: card.customArtworkUrl ?? null,
      receipt: normalizeReceipt(card.receipt),
    });
    return;
  }

  sendJson(res, 405, { error: 'Method Not Allowed' });
}

async function handleBlessingApi(req, res) {
  if (req.method !== 'POST') {
    sendJson(res, 405, { error: 'Method Not Allowed' });
    return;
  }
  const bodyRes = await readJsonBody(req, MAX_BLESSING_BODY_BYTES);
  const payload = bodyRes.ok && bodyRes.data && typeof bodyRes.data === 'object' ? bodyRes.data : {};
  const apiKey = (RUNTIME_ENV.AI_API_KEY || '').trim();
  const baseUrl = (RUNTIME_ENV.AI_API_BASE_URL || 'https://api.deepseek.com/v1').replace(/\/+$/, '');
  const model = (RUNTIME_ENV.AI_MODEL || 'deepseek-chat').trim();

  if (!apiKey) {
    sendJson(res, 200, { text: '', source: 'fallback', reason: 'missing_api_key' });
    return;
  }

  const recipientDesc = RECIPIENT_LABELS[payload.recipientType || 'friend'] || '朋友';
  const toneDesc = TONE_LABELS[payload.tone || 'warm'] || TONE_LABELS.warm;
  const maxLen = payload.tone === 'short' ? '16到28个字' : '32到60个字';
  const occasionLabel =
    payload.occasionId === 'newyear'
      ? '2027 丁未羊年新年（可自然融入吉羊、三阳开泰或喜气洋洋的意象，不生硬）'
      : payload.occasionId === 'birthday'
        ? '生日'
        : '圣诞节';
  const userPrompt = [
    `请帮我写一句中文${occasionLabel}贺卡祝福语。`,
    `发送对象：${recipientDesc}`,
    payload.toName?.trim()
      ? `对方称呼：${payload.toName.trim()}（贺卡抬头已写 Dear 称呼，正文开头不要再重复“XX：”或称呼抬头）`
      : '',
    payload.fromName?.trim()
      ? `落款署名：${payload.fromName.trim()}（正文中不要重复写落款）`
      : '',
    `语言风格：${toneDesc}`,
    payload.hint?.trim() ? `补充关键词/场景：${payload.hint.trim()}` : '',
    `要求：长度控制在${maxLen}；不要堆砌“祝你圣诞快乐万事如意”这种老套模板词；不要加引号、不要加表情符号、不要解释，只输出祝福语正文。`,
  ]
    .filter(Boolean)
    .join('\n');

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    const response = await fetch(`${baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        temperature: 0.85,
        max_tokens: 180,
        messages: [
          {
            role: 'system',
            content:
              '你是一位擅长写节日贺卡文案的作家，文笔细腻自然、克制真挚，绝不油腻和机械套话。',
          },
          { role: 'user', content: userPrompt },
        ],
      }),
      signal: controller.signal,
    });
    if (!response.ok) {
      sendJson(res, 200, { text: '', source: 'fallback', reason: `upstream_${response.status}` });
      return;
    }
    const data = await response.json();
    const rawText = data?.choices?.[0]?.message?.content?.trim() || '';
    const cleaned = rawText.replace(/^[「“"']|[」”"']$/g, '').trim();
    if (!cleaned) {
      sendJson(res, 200, { text: '', source: 'fallback', reason: 'empty_completion' });
      return;
    }
    sendJson(res, 200, { text: cleaned, source: 'ai' });
  } catch {
    sendJson(res, 200, { text: '', source: 'fallback', reason: 'network_or_timeout' });
  } finally {
    clearTimeout(timer);
  }
}

function handleConfigApi(req, res) {
  if (req.method !== 'GET') {
    sendJson(res, 405, { error: 'Method Not Allowed' });
    return;
  }
  const rawOccasion = (RUNTIME_ENV.DEFAULT_OCCASION || 'christmas').trim();
  const defaultOccasion = ['christmas', 'newyear', 'birthday'].includes(rawOccasion)
    ? rawOccasion
    : 'christmas';
  sendJson(res, 200, {
    defaultOccasion,
    merch: {
      wechatId: (RUNTIME_ENV.MERCH_WECHAT_ID || '').trim(),
      qrUrl: (RUNTIME_ENV.MERCH_QR_URL || '').trim(),
      serviceName: (RUNTIME_ENV.MERCH_SERVICE_NAME || 'MerryBox 专属定制管家').trim(),
      deliveryNote: (RUNTIME_ENV.MERCH_DELIVERY_NOTE || '支持 1 件起订 · 48 小时印制发货').trim(),
    },
  });
}

async function handleMerchInquiryApi(req, res) {
  if (req.method !== 'POST') {
    sendJson(res, 405, { error: 'Method Not Allowed' });
    return;
  }
  const bodyRes = await readJsonBody(req, 8_192);
  if (!bodyRes.ok) {
    sendJson(res, bodyRes.status, { error: bodyRes.error });
    return;
  }
  const raw = bodyRes.data && typeof bodyRes.data === 'object' ? bodyRes.data : {};
  const itemId = typeof raw.itemId === 'string' ? raw.itemId.trim() : '';
  if (!VALID_MERCH_ITEMS.has(itemId)) {
    sendJson(res, 400, { error: 'Invalid merch item' });
    return;
  }
  const rawCardId = typeof raw.cardId === 'string' ? raw.cardId.trim() : '';
  const cardId = rawCardId && VALID_ID_RE.test(rawCardId) ? rawCardId : null;
  const code = cardId ? `MB-${cardId}` : 'MB-LOCAL';
  const entry = {
    code,
    cardId,
    itemId,
    itemTitle: typeof raw.itemTitle === 'string' ? raw.itemTitle.trim().slice(0, 48) : itemId,
    priceLabel: typeof raw.priceLabel === 'string' ? raw.priceLabel.trim().slice(0, 24) : '',
    createdAt: Date.now(),
  };

  await ensureOrdersLoaded();
  localOrders.push(entry);
  try {
    await persistOrders();
  } catch {
    // Non-fatal if disk write fails
  }
  sendJson(res, 201, { ok: true, code });
}

function getCacheControl(pathname) {
  if (pathname.startsWith('/assets/')) return 'public, max-age=31536000, immutable';
  if (
    pathname.startsWith('/artworks/') ||
    pathname.startsWith('/envelopes/') ||
    pathname.startsWith('/mockups/') ||
    pathname.startsWith('/stickers/')
  ) {
    return 'public, max-age=2592000';
  }
  return 'no-cache';
}

async function serveFile(res, filePath, cacheControl, isHead) {
  const ext = path.extname(filePath).toLowerCase();
  res.statusCode = 200;
  res.setHeader('Content-Type', MIME_TYPES[ext] || 'application/octet-stream');
  res.setHeader('Cache-Control', cacheControl);
  if (isHead) {
    const stat = await fsp.stat(filePath);
    res.setHeader('Content-Length', stat.size);
    res.end();
    return;
  }
  const stream = fs.createReadStream(filePath);
  stream.on('error', () => {
    if (!res.headersSent) {
      res.statusCode = 500;
      res.end('Internal Server Error');
    } else {
      res.end();
    }
  });
  stream.pipe(res);
}

const server = http.createServer(async (req, res) => {
  try {
    const parsedUrl = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
    const pathname = decodeURIComponent(parsedUrl.pathname);

    if (pathname === '/api/cards' || pathname.startsWith('/api/cards/')) {
      await handleCardsApi(req, res, parsedUrl);
      return;
    }
    if (pathname === '/api/blessing') {
      await handleBlessingApi(req, res);
      return;
    }
    if (pathname === '/api/config') {
      handleConfigApi(req, res);
      return;
    }
    if (pathname === '/api/merch-inquiry') {
      await handleMerchInquiryApi(req, res);
      return;
    }

    if (req.method !== 'GET' && req.method !== 'HEAD') {
      res.statusCode = 405;
      res.end('Method Not Allowed');
      return;
    }

    const isHead = req.method === 'HEAD';
    const relativePath = pathname.replace(/^\/+/, '');
    const candidate = relativePath ? path.resolve(DIST_DIR, relativePath) : INDEX_PATH;
    const isSafeSubpath =
      candidate === DIST_DIR || candidate.startsWith(`${DIST_DIR}${path.sep}`);

    if (isSafeSubpath && relativePath) {
      try {
        const stat = await fsp.stat(candidate);
        if (stat.isFile()) {
          await serveFile(res, candidate, getCacheControl(pathname), isHead);
          return;
        }
      } catch {
        // Fall through to SPA check below
      }
      if (pathname.startsWith('/assets/') || path.extname(pathname)) {
        res.statusCode = 404;
        res.end('Not Found');
        return;
      }
    }

    await serveFile(res, INDEX_PATH, 'no-cache', isHead);
  } catch {
    if (!res.headersSent) {
      res.statusCode = 500;
      res.end('Internal Server Error');
    } else {
      res.end();
    }
  }
});

server.listen(PORT, HOST, () => {
  console.log(`MerryBox production server listening on http://${HOST}:${PORT}`);
});
