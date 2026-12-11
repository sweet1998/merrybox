/**
 * Phase-2 AI Image Transformation Abstraction (Plan B / Plan C Extension Hook)
 *
 * In Plan A (current MVP), AI image transformation is disabled by default so the app
 * runs with zero image-generation cost. Flipping `VITE_ENABLE_AI_IMAGE=true` and
 * wiring a provider implementation unlocks Plan B (daily-capped) or Plan C (redeem-code).
 */

export type AIImageStyleId = 'felt-plush' | 'vintage-storybook' | 'blindbox-3d' | 'film-snow';

export interface AIImageTransformRequest {
  sourceImageDataUrl: string;
  styleId: AIImageStyleId;
  redeemCode?: string;
}

export interface AIImageTransformResult {
  ok: boolean;
  dataUrl?: string;
  error?: string;
  remainingQuota?: number;
}

export interface AIImageProvider {
  readonly name: string;
  transform(request: AIImageTransformRequest): Promise<AIImageTransformResult>;
}

export interface DailyQuotaGuard {
  canUse(): Promise<{ allowed: boolean; remaining: number }>;
  consume(): Promise<void>;
}

export interface RedeemCodeValidator {
  verify(code: string): Promise<{ valid: boolean; credits: number }>;
}

export const AI_IMAGE_ENABLED = import.meta.env.VITE_ENABLE_AI_IMAGE === 'true';

export const AI_STYLE_PREVIEW_OPTIONS: Array<{
  id: AIImageStyleId;
  label: string;
  desc: string;
}> = [
  { id: 'felt-plush', label: '羊毛毡软萌风', desc: '毛绒针织质感，宠物/情侣最出片' },
  { id: 'vintage-storybook', label: '复古绘本风', desc: '暖光手绘油画质感，适合节日贺卡' },
  { id: 'blindbox-3d', label: '潮玩盲盒风', desc: 'Q 版立体手办质感，适合头像与挂件' },
  { id: 'film-snow', label: '雪夜胶片风', desc: '冬日街头闪光灯氛围感写真' },
];

export const placeholderAIImageProvider: AIImageProvider = {
  name: 'plan-b-c-reserved',
  async transform() {
    return {
      ok: false,
      error: '当前为方案 A 零成本极速版；开启 VITE_ENABLE_AI_IMAGE 并接入生图 API 后即可解锁。',
    };
  },
};
