export interface BlessingRequestPayload {
  recipientType?: 'friend' | 'lover' | 'family' | 'colleague' | 'self';
  tone?: 'warm' | 'funny' | 'poetic' | 'short';
  toName?: string;
  fromName?: string;
  hint?: string;
}

const RECIPIENT_LABELS: Record<string, string> = {
  friend: '好朋友/闺蜜/哥们',
  lover: '恋人/爱人/暧昧对象',
  family: '家人/父母',
  colleague: '同事/合作伙伴',
  self: '自己',
};

const TONE_LABELS: Record<string, string> = {
  warm: '走心温暖、有烟火气和治愈感',
  funny: '幽默调皮、略带一点可爱的发疯或段子感但真诚',
  poetic: '文艺浪漫、有冬日画面感与诗意',
  short: '简短高级、留白克制、适合印在贺卡封面',
};

export async function generateBlessingWithEnv(
  payload: BlessingRequestPayload,
  env: Record<string, string | undefined>
): Promise<{ text: string; source: 'ai' | 'fallback'; reason?: string }> {
  const apiKey = (env.AI_API_KEY || '').trim();
  const baseUrl = (env.AI_API_BASE_URL || 'https://api.deepseek.com/v1').replace(/\/+$/, '');
  const model = (env.AI_MODEL || 'deepseek-chat').trim();

  if (!apiKey) {
    return { text: '', source: 'fallback', reason: 'missing_api_key' };
  }

  const recipientDesc = RECIPIENT_LABELS[payload.recipientType || 'friend'] || '朋友';
  const toneDesc = TONE_LABELS[payload.tone || 'warm'] || TONE_LABELS.warm;
  const maxLen = payload.tone === 'short' ? '16到28个字' : '32到60个字';

  const userPrompt = [
    `请帮我写一句中文圣诞节贺卡祝福语。`,
    `发送对象：${recipientDesc}`,
    payload.toName?.trim()
      ? `对方称呼：${payload.toName.trim()}（贺卡抬头已写 Dear 称呼，正文开头不要再重复“XX：”或称呼抬头）`
      : '',
    payload.fromName?.trim() ? `落款署名：${payload.fromName.trim()}（正文中不要重复写落款）` : '',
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
      return { text: '', source: 'fallback', reason: `upstream_${response.status}` };
    }

    const data = (await response.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const rawText = data.choices?.[0]?.message?.content?.trim() || '';
    const cleaned = rawText.replace(/^[「“"']|[」”"']$/g, '').trim();

    if (!cleaned) {
      return { text: '', source: 'fallback', reason: 'empty_completion' };
    }

    return { text: cleaned, source: 'ai' };
  } catch {
    return { text: '', source: 'fallback', reason: 'network_or_timeout' };
  } finally {
    clearTimeout(timer);
  }
}

interface ServerlessReq {
  method?: string;
  body?: unknown;
}

interface ServerlessRes {
  statusCode: number;
  setHeader: (name: string, value: string) => void;
  end: (chunk?: string) => void;
}

export default async function handler(req: ServerlessReq, res: ServerlessRes): Promise<void> {
  if (req.method !== 'POST') {
    res.statusCode = 405;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.end(JSON.stringify({ error: 'Method Not Allowed' }));
    return;
  }

  let payload: BlessingRequestPayload = {};
  if (typeof req.body === 'string') {
    try {
      payload = JSON.parse(req.body) as BlessingRequestPayload;
    } catch {
      payload = {};
    }
  } else if (req.body && typeof req.body === 'object') {
    payload = req.body as BlessingRequestPayload;
  }

  const result = await generateBlessingWithEnv(payload, process.env);
  res.statusCode = 200;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(result));
}
