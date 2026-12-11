import { pickCuratedBlessing } from '../data/blessings';
import type { BlessingTone, RecipientType } from '../types/studio';

export interface GenerateBlessingParams {
  recipientType: RecipientType;
  tone: BlessingTone;
  toName: string;
  fromName: string;
  currentText?: string;
}

export async function generateChristmasBlessing(
  params: GenerateBlessingParams
): Promise<{ text: string; source: 'ai' | 'curated' }> {
  try {
    const res = await fetch('/api/blessing', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        recipientType: params.recipientType,
        tone: params.tone,
        toName: params.toName,
        fromName: params.fromName,
      }),
    });

    if (res.ok) {
      const data = (await res.json()) as { text?: string; source?: 'ai' | 'fallback' };
      if (data.source === 'ai' && data.text && data.text.trim()) {
        return { text: data.text.trim(), source: 'ai' };
      }
    }
  } catch {
    // Graceful silent fallback to local curated library
  }

  return {
    text: pickCuratedBlessing(
      params.recipientType,
      params.tone,
      params.toName,
      params.currentText
    ),
    source: 'curated',
  };
}
